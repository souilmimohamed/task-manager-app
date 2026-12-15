namespace TaskManager.Api.Models;

public sealed class TaskNotification
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    public required string UserId { get; set; }

    public UserAccount User { get; set; } = null!;

    public string? TaskId { get; set; }

    public TaskItem? Task { get; set; }

    public required string Title { get; set; }

    public required string Message { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public bool IsRead { get; set; }
}
