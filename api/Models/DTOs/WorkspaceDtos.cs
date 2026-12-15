using System.ComponentModel.DataAnnotations;

namespace TaskManager.Api.Models.DTOs;

public sealed record WorkspaceUserDto(
    string Id,
    string Name,
    string Username,
    string ProfileId,
    string Status);

public sealed class WorkspaceUserWriteRequest
{
    [Required, StringLength(160)]
    public required string Name { get; init; }

    [Required, StringLength(64, MinimumLength = 3)]
    public required string Username { get; init; }

    [StringLength(128, MinimumLength = 12)]
    public string? Password { get; init; }

    [StringLength(32)]
    public string? ProfileId { get; init; }

    [Required, RegularExpression("^(Active|Invited)$")]
    public string Status { get; init; } = WorkspaceUserStatuses.Active;
}

public sealed record AccessProfileDto(
    string Id,
    string Name,
    string Description,
    IReadOnlyList<string> Permissions);

public sealed class AccessProfileWriteRequest
{
    [Required, StringLength(100)]
    public required string Name { get; init; }

    [StringLength(500)]
    public string Description { get; init; } = string.Empty;

    [MaxLength(6)]
    public string[] Permissions { get; init; } = [];
}

