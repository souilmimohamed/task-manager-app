namespace TaskManager.Api.Models;

public sealed class TaskComment
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    public required string TaskId { get; set; }

    public TaskItem Task { get; set; } = null!;

    public string? AuthorUserId { get; set; }

    public UserAccount? Author { get; set; }

    public required string AuthorName { get; set; }

    public required string Message { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
