using System.ComponentModel.DataAnnotations;

namespace TaskManager.Api.Models;

public sealed record RegisterRequest(
    [Required, StringLength(64, MinimumLength = 3)] string Username,
    [Required, MinLength(12), StringLength(128)] string Password);

public sealed record LoginRequest(
    [Required, StringLength(64, MinimumLength = 3)] string Username,
    [Required, StringLength(128)] string Password);

public sealed record AuthAccess(
    string Id,
    string Name,
    string Username,
    string? ProfileId,
    string? ProfileName,
    IReadOnlyList<string> Permissions);

public sealed record AuthResponse(string AccessToken, DateTime ExpiresAtUtc, AuthAccess Access);
