using System.ComponentModel.DataAnnotations;

namespace TaskManager.Api.Models.DTOs;

public sealed record SubtaskDto(string Id, string Title, bool Done);

public sealed record TaskDto(
    string Id,
    string Title,
    string Description,
    string Status,
    IReadOnlyList<string> Labels,
    string? ProjectId,
    string Color,
    DateOnly? DueDate,
    string? AssigneeId,
    string Assignee,
    IReadOnlyList<SubtaskDto> Subtasks,
    DateTimeOffset CreatedAt);

public sealed record TaskAssigneeDto(string Id, string Name);

public sealed class TaskWriteRequest
{
    [Required, StringLength(200)]
    public required string Title { get; init; }

    [StringLength(4000)]
    public string Description { get; init; } = string.Empty;

    [Required, RegularExpression("^(To Do|In Progress|Review|Done)$")]
    public string Status { get; init; } = TaskStatuses.ToDo;

    public string[] Labels { get; init; } = [];

    public string? ProjectId { get; init; }

    [Required, RegularExpression("^#[0-9A-Fa-f]{6}$")]
    public string Color { get; init; } = "#7057e8";

    public DateOnly? DueDate { get; init; }

    [StringLength(32)]
    public string? AssigneeId { get; init; }

    public IReadOnlyList<SubtaskWriteRequest> Subtasks { get; init; } = [];
}

public sealed class SubtaskWriteRequest
{
    [StringLength(32)]
    public string? Id { get; init; }

    [Required, StringLength(200)]
    public required string Title { get; init; }

    public bool Done { get; init; }
}

public sealed record ProjectDto(string Id, string Name, string Color);

public sealed class ProjectWriteRequest
{
    [Required, StringLength(120)]
    public required string Name { get; init; }

    [Required, RegularExpression("^#[0-9A-Fa-f]{6}$")]
    public string Color { get; init; } = "#7057e8";
}

public sealed record TaskLabelDto(string Id, string Name, string Color);

public sealed class TaskLabelWriteRequest
{
    [Required, StringLength(80)]
    public required string Name { get; init; }

    [Required, RegularExpression("^#[0-9A-Fa-f]{6}$")]
    public string Color { get; init; } = "#7057e8";
}
