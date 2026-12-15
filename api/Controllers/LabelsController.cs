using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManager.Api.Data;
using TaskManager.Api.Models;
using TaskManager.Api.Models.DTOs;
using TaskManager.Api.Services;

namespace TaskManager.Api.Controllers;

[ApiController]
[Route("api/labels")]
[Authorize]
public sealed class LabelsController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = "ViewTasksOrSettings")]
    public async Task<ActionResult<IReadOnlyList<TaskLabelDto>>> GetAll(CancellationToken cancellationToken)
    {
        var labels = await dbContext.TaskLabels
            .AsNoTracking()
            .OrderBy(label => label.Name)
            .Select(label => new TaskLabelDto(label.Id, label.Name, label.Color))
            .ToListAsync(cancellationToken);
        return Ok(labels);
    }

    [HttpGet("{id}")]
    [Authorize(Policy = "ViewTasksOrSettings")]
    public async Task<ActionResult<TaskLabelDto>> GetById(string id, CancellationToken cancellationToken)
    {
        var label = await dbContext.TaskLabels
            .AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        return label is null ? NotFound() : Ok(ToDto(label));
    }

    [HttpPost]
    [Authorize(Policy = "ManageSettings")]
    public async Task<ActionResult<TaskLabelDto>> Create(
        TaskLabelWriteRequest request,
        CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (name.Length == 0)
        {
            ModelState.AddModelError(nameof(request.Name), "A label name is required.");
            return ValidationProblem(ModelState);
        }

        if (await HasName(name, null, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "A label with this name already exists." });
        }

        var id = ResourceIdGenerator.FromName(name);
        if (await dbContext.TaskLabels.AnyAsync(label => label.Id == id, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "A label with a similar name already exists." });
        }

        var label = new TaskLabel
        {
            Id = id,
            Name = name,
            Color = request.Color,
        };
        dbContext.TaskLabels.Add(label);
        await dbContext.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = label.Id }, ToDto(label));
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "ManageSettings")]
    public async Task<ActionResult<TaskLabelDto>> Update(
        string id,
        TaskLabelWriteRequest request,
        CancellationToken cancellationToken)
    {
        var label = await dbContext.TaskLabels
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (label is null) return NotFound();

        var name = request.Name.Trim();
        if (name.Length == 0)
        {
            ModelState.AddModelError(nameof(request.Name), "A label name is required.");
            return ValidationProblem(ModelState);
        }

        if (await HasName(name, id, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "A label with this name already exists." });
        }

        label.Name = name;
        label.Color = request.Color;
        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(ToDto(label));
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "ManageSettings")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        var label = await dbContext.TaskLabels
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (label is null) return NotFound();

        dbContext.TaskLabels.Remove(label);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private Task<bool> HasName(string name, string? excludedId, CancellationToken cancellationToken)
    {
        var labels = dbContext.TaskLabels.Where(label => label.Name.ToLower() == name.ToLower());
        if (excludedId is not null) labels = labels.Where(label => label.Id != excludedId);
        return labels.AnyAsync(cancellationToken);
    }

    private static TaskLabelDto ToDto(TaskLabel label) => new(label.Id, label.Name, label.Color);
}
