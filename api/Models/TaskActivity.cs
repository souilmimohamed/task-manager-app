namespace TaskManager.Api.Models;

public sealed class TaskActivity
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    public string? TaskId { get; set; }

    public TaskItem? Task { get; set; }

    public string Action { get; set; } = string.Empty;

    public string? ActorUserId { get; set; }

    public UserAccount? Actor { get; set; }

    public required string ActorName { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
