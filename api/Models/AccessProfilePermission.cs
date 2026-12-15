namespace TaskManager.Api.Models;

public sealed class AccessProfilePermission
{
    public required string ProfileId { get; set; }

    public required string PermissionId { get; set; }

    public AccessProfile Profile { get; set; } = null!;
}
