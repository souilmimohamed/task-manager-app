namespace TaskManager.Api.Models;

public sealed class TaskSubtask
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    public required string TaskId { get; set; }

    public TaskItem Task { get; set; } = null!;

    public required string Title { get; set; }

    public bool IsDone { get; set; }

    public int Position { get; set; }
}
