using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManager.Api.Data;
using TaskManager.Api.Models;
using TaskManager.Api.Models.DTOs;
using TaskManager.Api.Services;

namespace TaskManager.Api.Controllers;

[ApiController]
[Route("api/projects")]
[Authorize]
public sealed class ProjectsController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = "ViewTasksOrSettings")]
    public async Task<ActionResult<IReadOnlyList<ProjectDto>>> GetAll(CancellationToken cancellationToken)
    {
        var projects = await dbContext.Projects
            .AsNoTracking()
            .OrderBy(project => project.Name)
            .Select(project => new ProjectDto(project.Id, project.Name, project.Color))
            .ToListAsync(cancellationToken);
        return Ok(projects);
    }

    [HttpGet("{id}")]
    [Authorize(Policy = "ViewTasksOrSettings")]
    public async Task<ActionResult<ProjectDto>> GetById(string id, CancellationToken cancellationToken)
    {
        var project = await dbContext.Projects
            .AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        return project is null ? NotFound() : Ok(ToDto(project));
    }

    [HttpPost]
    [Authorize(Policy = "ManageSettings")]
    public async Task<ActionResult<ProjectDto>> Create(
        ProjectWriteRequest request,
        CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (name.Length == 0)
        {
            ModelState.AddModelError(nameof(request.Name), "A project name is required.");
            return ValidationProblem(ModelState);
        }

        if (await HasName(name, null, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "A project with this name already exists." });
        }

        var id = ResourceIdGenerator.FromName(name);
        if (await dbContext.Projects.AnyAsync(project => project.Id == id, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "A project with a similar name already exists." });
        }

        var project = new Project
        {
            Id = id,
            Name = name,
            Color = request.Color,
        };
        dbContext.Projects.Add(project);
        await dbContext.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = project.Id }, ToDto(project));
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "ManageSettings")]
    public async Task<ActionResult<ProjectDto>> Update(
        string id,
        ProjectWriteRequest request,
        CancellationToken cancellationToken)
    {
        var project = await dbContext.Projects
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (project is null) return NotFound();

        var name = request.Name.Trim();
        if (name.Length == 0)
        {
            ModelState.AddModelError(nameof(request.Name), "A project name is required.");
            return ValidationProblem(ModelState);
        }

        if (await HasName(name, id, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "A project with this name already exists." });
        }

        project.Name = name;
        project.Color = request.Color;
        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(ToDto(project));
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "ManageSettings")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        var project = await dbContext.Projects
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (project is null) return NotFound();

        dbContext.Projects.Remove(project);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private Task<bool> HasName(string name, string? excludedId, CancellationToken cancellationToken)
    {
        var projects = dbContext.Projects.Where(project => project.Name.ToLower() == name.ToLower());
        if (excludedId is not null) projects = projects.Where(project => project.Id != excludedId);
        return projects.AnyAsync(cancellationToken);
    }

    private static ProjectDto ToDto(Project project) => new(project.Id, project.Name, project.Color);
}
