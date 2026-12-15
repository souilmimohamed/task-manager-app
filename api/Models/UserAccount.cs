namespace TaskManager.Api.Models;

public sealed class UserAccount
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    public required string Name { get; set; }

    public required string Username { get; set; }

    public string? PasswordHash { get; set; }

    public string Status { get; set; } = WorkspaceUserStatuses.Active;

    public string? ProfileId { get; set; }

    public AccessProfile? Profile { get; set; }

    public ICollection<TaskItem> AssignedTasks { get; set; } = [];

    public ICollection<TaskComment> Comments { get; set; } = [];

    public ICollection<TaskActivity> ActivityEntries { get; set; } = [];

    public ICollection<TaskNotification> Notifications { get; set; } = [];
}
