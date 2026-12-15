using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManager.Api.Data;
using TaskManager.Api.Models;
using TaskManager.Api.Models.DTOs;

namespace TaskManager.Api.Controllers;

[ApiController]
[Route("api/tasks")]
[Authorize]
public sealed class TasksController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = "ViewTasks")]
    public async Task<ActionResult<IReadOnlyList<TaskDto>>> GetAll(CancellationToken cancellationToken)
    {
        var tasks = await QueryTasks()
            .OrderByDescending(task => task.CreatedAt)
            .ToListAsync(cancellationToken);
        return Ok(tasks.Select(ToDto).ToArray());
    }

    [HttpGet("assignees")]
    [Authorize(Policy = "ViewTasks")]
    public async Task<ActionResult<IReadOnlyList<TaskAssigneeDto>>> GetAssignees(
        CancellationToken cancellationToken)
    {
        var assignees = await dbContext.Users
            .AsNoTracking()
            .Where(user => user.Status == WorkspaceUserStatuses.Active)
            .OrderBy(user => user.Name)
            .Select(user => new TaskAssigneeDto(user.Id, user.Name))
            .ToListAsync(cancellationToken);
        return Ok(assignees);
    }

    [HttpGet("{id}")]
    [Authorize(Policy = "ViewTasks")]
    public async Task<ActionResult<TaskDto>> GetById(string id, CancellationToken cancellationToken)
    {
        var task = await QueryTasks().SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        return task is null ? NotFound() : Ok(ToDto(task));
    }

    [HttpPost]
    [Authorize(Policy = "CreateTasks")]
    public async Task<ActionResult<TaskDto>> Create(
        TaskWriteRequest request,
        CancellationToken cancellationToken)
    {
        var references = await ResolveReferences(request, cancellationToken);
        if (references is null) return ValidationProblem(ModelState);

        var task = new TaskItem
        {
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Status = request.Status,
            ProjectId = references.Project?.Id,
            Project = references.Project,
            Color = request.Color,
            DueDate = request.DueDate,
            AssigneeId = references.Assignee?.Id,
            Assignee = references.Assignee,
        };
        task.LabelLinks = references.Labels.Select(label => new TaskLabelLink
        {
            TaskId = task.Id,
            LabelId = label.Id,
            Label = label,
        }).ToList();
        task.Subtasks = ToSubtasks(task.Id, request.Subtasks);

        dbContext.Tasks.Add(task);
        await dbContext.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = task.Id }, ToDto(task));
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "EditTasks")]
    public async Task<ActionResult<TaskDto>> Update(
        string id,
        TaskWriteRequest request,
        CancellationToken cancellationToken)
    {
        var task = await dbContext.Tasks
            .Include(item => item.LabelLinks)
            .Include(item => item.Subtasks)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (task is null) return NotFound();

        var references = await ResolveReferences(request, cancellationToken);
        if (references is null) return ValidationProblem(ModelState);

        task.Title = request.Title.Trim();
        task.Description = request.Description.Trim();
        task.Status = request.Status;
        task.ProjectId = references.Project?.Id;
        task.Project = references.Project;
        task.Color = request.Color;
        task.DueDate = request.DueDate;
        task.AssigneeId = references.Assignee?.Id;
        task.Assignee = references.Assignee;

        dbContext.TaskLabelsOnTasks.RemoveRange(task.LabelLinks);
        task.LabelLinks = references.Labels.Select(label => new TaskLabelLink
        {
            TaskId = task.Id,
            LabelId = label.Id,
            Label = label,
        }).ToList();
        dbContext.Subtasks.RemoveRange(task.Subtasks);
        task.Subtasks = ToSubtasks(task.Id, request.Subtasks);

        await dbContext.SaveChangesAsync(cancellationToken);
        var updatedTask = await QueryTasks().SingleAsync(item => item.Id == id, cancellationToken);
        return Ok(ToDto(updatedTask));
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "DeleteTasks")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        var task = await dbContext.Tasks.SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (task is null) return NotFound();

        dbContext.Tasks.Remove(task);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private IQueryable<TaskItem> QueryTasks() =>
        dbContext.Tasks
            .AsNoTracking()
            .Include(task => task.Assignee)
            .Include(task => task.LabelLinks)
                .ThenInclude(link => link.Label)
            .Include(task => task.Subtasks);

    private async Task<TaskReferences?> ResolveReferences(
        TaskWriteRequest request,
        CancellationToken cancellationToken)
    {
        var labelIds = (request.Labels ?? [])
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Distinct(StringComparer.Ordinal)
            .ToArray();
        var labels = await dbContext.TaskLabels
            .Where(label => labelIds.Contains(label.Id))
            .ToListAsync(cancellationToken);
        if (labels.Count != labelIds.Length)
            ModelState.AddModelError(nameof(request.Labels), "One or more selected labels do not exist.");

        Project? project = null;
        if (!string.IsNullOrWhiteSpace(request.ProjectId))
        {
            project = await dbContext.Projects
                .SingleOrDefaultAsync(item => item.Id == request.ProjectId, cancellationToken);
            if (project is null)
                ModelState.AddModelError(nameof(request.ProjectId), "The selected project does not exist.");
        }

        UserAccount? assignee = null;
        if (!string.IsNullOrWhiteSpace(request.AssigneeId))
        {
            assignee = await dbContext.Users
                .SingleOrDefaultAsync(
                    user => user.Id == request.AssigneeId && user.Status == WorkspaceUserStatuses.Active,
                    cancellationToken);
            if (assignee is null)
                ModelState.AddModelError(nameof(request.AssigneeId), "The selected assignee is not active.");
        }

        return ModelState.IsValid ? new TaskReferences(labels, project, assignee) : null;
    }

    private static List<TaskSubtask> ToSubtasks(
        string taskId,
        IReadOnlyList<SubtaskWriteRequest>? subtasks) =>
        (subtasks ?? [])
            .Select((subtask, index) => new TaskSubtask
            {
                TaskId = taskId,
                Title = subtask.Title.Trim(),
                IsDone = subtask.Done,
                Position = index,
            })
            .Where(subtask => subtask.Title.Length > 0)
            .ToList();

    private static TaskDto ToDto(TaskItem task) =>
        new(
            task.Id,
            task.Title,
            task.Description,
            task.Status,
            task.LabelLinks.Select(link => link.LabelId).OrderBy(id => id).ToArray(),
            task.ProjectId,
            task.Color,
            task.DueDate,
            task.AssigneeId,
            task.Assignee?.Name ?? string.Empty,
            task.Subtasks.OrderBy(subtask => subtask.Position)
                .Select(subtask => new SubtaskDto(subtask.Id, subtask.Title, subtask.IsDone))
                .ToArray(),
            task.CreatedAt);

    private sealed record TaskReferences(
        IReadOnlyList<TaskLabel> Labels,
        Project? Project,
        UserAccount? Assignee);
}
