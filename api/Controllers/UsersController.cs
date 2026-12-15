using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManager.Api.Data;
using TaskManager.Api.Models;
using TaskManager.Api.Models.DTOs;

namespace TaskManager.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = "ManageUsers")]
public sealed class UsersController(
    AppDbContext dbContext,
    IPasswordHasher<UserAccount> passwordHasher) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<WorkspaceUserDto>>> GetAll(
        CancellationToken cancellationToken)
    {
        var users = await dbContext.Users
            .AsNoTracking()
            .OrderBy(user => user.Name)
            .Select(user => new WorkspaceUserDto(
                user.Id,
                user.Name,
                user.Username,
                user.ProfileId ?? string.Empty,
                user.Status))
            .ToListAsync(cancellationToken);

        return Ok(users);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<WorkspaceUserDto>> GetById(
        string id,
        CancellationToken cancellationToken)
    {
        var user = await dbContext.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        return user is null ? NotFound() : Ok(ToDto(user));
    }

    [HttpPost]
    public async Task<ActionResult<WorkspaceUserDto>> Create(
        WorkspaceUserWriteRequest request,
        CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        var username = NormalizeUsername(request.Username);
        if (name.Length == 0 || username is null || !IsValidUsername(username))
        {
            ModelState.AddModelError(
                nameof(request.Username),
                "A username between 3 and 64 characters is required.");
            return ValidationProblem(ModelState);
        }

        if (await dbContext.Users.AnyAsync(user => user.Username == username, cancellationToken))
        {
            return Conflict(new ProblemDetails
            {
                Title = "A user with this username already exists.",
            });
        }

        var profileId = NormalizeProfileId(request.ProfileId);
        if (profileId is not null && !await ProfileExists(profileId, cancellationToken))
        {
            return BadRequest(new ProblemDetails { Title = "The selected access profile does not exist." });
        }

        if (request.Status == WorkspaceUserStatuses.Active &&
            string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new ProblemDetails
            {
                Title = "A password is required when creating an active user. Create the user as Invited otherwise.",
            });
        }

        var user = new UserAccount
        {
            Name = name,
            Username = username,
            ProfileId = profileId,
            Status = request.Status,
        };
        if (!string.IsNullOrWhiteSpace(request.Password))
        {
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
        }

        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(nameof(GetById), new { id = user.Id }, ToDto(user));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<WorkspaceUserDto>> Update(
        string id,
        WorkspaceUserWriteRequest request,
        CancellationToken cancellationToken)
    {
        var user = await dbContext.Users
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (user is null) return NotFound();

        var name = request.Name.Trim();
        var username = NormalizeUsername(request.Username) ?? user.Username;
        if (name.Length == 0 || !IsValidUsername(username))
        {
            ModelState.AddModelError(
                nameof(request.Username),
                "A username between 3 and 64 characters is required.");
            return ValidationProblem(ModelState);
        }

        if (await dbContext.Users.AnyAsync(
            other => other.Id != id && other.Username == username,
            cancellationToken))
        {
            return Conflict(new ProblemDetails
            {
                Title = "A user with this username already exists.",
            });
        }

        var profileId = NormalizeProfileId(request.ProfileId);
        if (profileId is not null && !await ProfileExists(profileId, cancellationToken))
        {
            return BadRequest(new ProblemDetails { Title = "The selected access profile does not exist." });
        }

        var password = request.Password;
        if (request.Status == WorkspaceUserStatuses.Active &&
            user.PasswordHash is null &&
            string.IsNullOrWhiteSpace(password))
        {
            return BadRequest(new ProblemDetails
            {
                Title = "A password is required before activating this user.",
            });
        }

        user.Name = name;
        user.Username = username;
        user.ProfileId = profileId;
        user.Status = request.Status;
        if (!string.IsNullOrWhiteSpace(password))
        {
            user.PasswordHash = passwordHasher.HashPassword(user, password);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(ToDto(user));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (user is null) return NotFound();

        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.Equals(currentUserId, user.Id, StringComparison.Ordinal))
        {
            return Conflict(new ProblemDetails { Title = "You cannot delete your own account." });
        }

        if (user.ProfileId == "administrator" &&
            !await dbContext.Users.AnyAsync(
                other => other.Id != user.Id &&
                         other.ProfileId == user.ProfileId &&
                         other.Status == WorkspaceUserStatuses.Active,
                cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "The last active administrator cannot be deleted." });
        }

        dbContext.Users.Remove(user);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private Task<bool> ProfileExists(string profileId, CancellationToken cancellationToken) =>
        dbContext.AccessProfiles.AnyAsync(profile => profile.Id == profileId, cancellationToken);

    private static string? NormalizeProfileId(string? profileId)
    {
        var value = profileId?.Trim();
        return string.IsNullOrEmpty(value) ? null : value;
    }

    private static string? NormalizeUsername(string? username)
    {
        var value = username?.Trim();
        return string.IsNullOrEmpty(value) ? null : value.ToLowerInvariant();
    }

    private static bool IsValidUsername(string username) =>
        username.Length is >= 3 and <= 64;

    private static WorkspaceUserDto ToDto(UserAccount user) =>
        new(user.Id, user.Name, user.Username, user.ProfileId ?? string.Empty, user.Status);
}
