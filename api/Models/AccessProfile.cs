namespace TaskManager.Api.Models;

public sealed class AccessProfile
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    public required string Name { get; set; }

    public string Description { get; set; } = string.Empty;

    public ICollection<AccessProfilePermission> Permissions { get; set; } = [];

    public ICollection<UserAccount> Users { get; set; } = [];
}
