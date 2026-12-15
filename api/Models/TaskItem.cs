namespace TaskManager.Api.Models;

public sealed class TaskItem
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    public required string Title { get; set; }

    public string Description { get; set; } = string.Empty;

    public string Status { get; set; } = TaskStatuses.ToDo;

    public string? ProjectId { get; set; }

    public Project? Project { get; set; }

    public required string Color { get; set; }

    public DateOnly? DueDate { get; set; }

    public string? AssigneeId { get; set; }

    public UserAccount? Assignee { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public ICollection<TaskLabelLink> LabelLinks { get; set; } = [];

    public ICollection<TaskSubtask> Subtasks { get; set; } = [];

    public ICollection<TaskComment> Comments { get; set; } = [];

    public ICollection<TaskActivity> ActivityEntries { get; set; } = [];

    public ICollection<TaskNotification> Notifications { get; set; } = [];
}
