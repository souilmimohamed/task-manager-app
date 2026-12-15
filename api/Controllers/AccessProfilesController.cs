using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManager.Api.Data;
using TaskManager.Api.Models;
using TaskManager.Api.Models.DTOs;

namespace TaskManager.Api.Controllers;

[ApiController]
[Route("api/access-profiles")]
[Authorize(Policy = "ManageUsers")]
public sealed class AccessProfilesController(AppDbContext dbContext) : ControllerBase
{
    private static readonly HashSet<string> AllowedPermissions =
    [
        "view-tasks",
        "create-tasks",
        "edit-tasks",
        "delete-tasks",
        "manage-users",
        "view-settings",
        "manage-settings",
    ];

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AccessProfileDto>>> GetAll(
        CancellationToken cancellationToken)
    {
        var profiles = await dbContext.AccessProfiles
            .AsNoTracking()
            .Include(profile => profile.Permissions)
            .OrderBy(profile => profile.Name)
            .ToListAsync(cancellationToken);

        return Ok(profiles.Select(ToDto).ToArray());
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<AccessProfileDto>> GetById(
        string id,
        CancellationToken cancellationToken)
    {
        var profile = await dbContext.AccessProfiles
            .AsNoTracking()
            .Include(candidate => candidate.Permissions)
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);

        return profile is null ? NotFound() : Ok(ToDto(profile));
    }

    [HttpPost]
    public async Task<ActionResult<AccessProfileDto>> Create(
        AccessProfileWriteRequest request,
        CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (name.Length == 0)
        {
            ModelState.AddModelError(nameof(request.Name), "A profile name is required.");
        }

        var permissions = NormalizePermissions(request.Permissions);
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        if (await HasProfileName(name, null, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "An access profile with this name already exists." });
        }

        var profileId = Guid.NewGuid().ToString("N");
        var profile = new AccessProfile
        {
            Id = profileId,
            Name = name,
            Description = request.Description?.Trim() ?? string.Empty,
            Permissions = permissions.Select(permission => new AccessProfilePermission
            {
                ProfileId = profileId,
                PermissionId = permission,
            }).ToList(),
        };

        dbContext.AccessProfiles.Add(profile);
        await dbContext.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(nameof(GetById), new { id = profile.Id }, ToDto(profile));
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<AccessProfileDto>> Update(
        string id,
        AccessProfileWriteRequest request,
        CancellationToken cancellationToken)
    {
        var profile = await dbContext.AccessProfiles
            .Include(candidate => candidate.Permissions)
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (profile is null) return NotFound();

        var name = request.Name.Trim();
        if (name.Length == 0)
        {
            ModelState.AddModelError(nameof(request.Name), "A profile name is required.");
        }

        var permissions = NormalizePermissions(request.Permissions);
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        if (await HasProfileName(name, id, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "An access profile with this name already exists." });
        }

        if (profile.Id == "administrator" && !permissions.Contains("manage-users"))
        {
            return Conflict(new ProblemDetails
            {
                Title = "The Administrator profile must retain the manage-users permission.",
            });
        }

        profile.Name = name;
        profile.Description = request.Description?.Trim() ?? string.Empty;
        dbContext.AccessProfilePermissions.RemoveRange(profile.Permissions);
        profile.Permissions = permissions.Select(permission => new AccessProfilePermission
        {
            ProfileId = profile.Id,
            PermissionId = permission,
        }).ToList();

        await dbContext.SaveChangesAsync(cancellationToken);
        return Ok(ToDto(profile));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken cancellationToken)
    {
        var profile = await dbContext.AccessProfiles
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (profile is null) return NotFound();

        if (profile.Id == "administrator")
        {
            return Conflict(new ProblemDetails
            {
                Title = "The built-in Administrator profile cannot be deleted.",
            });
        }

        dbContext.AccessProfiles.Remove(profile);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private string[] NormalizePermissions(string[]? permissions)
    {
        if (permissions is null)
        {
            ModelState.AddModelError(nameof(AccessProfileWriteRequest.Permissions), "Permissions are required.");
            return [];
        }

        if (permissions.Any(string.IsNullOrWhiteSpace))
        {
            ModelState.AddModelError(
                nameof(AccessProfileWriteRequest.Permissions),
                "The profile contains an empty or unsupported permission.");
            return [];
        }

        var normalized = permissions
            .Select(permission => permission.Trim())
            .Distinct(StringComparer.Ordinal)
            .ToArray();
        if (normalized.Any(permission => !AllowedPermissions.Contains(permission)))
        {
            ModelState.AddModelError(
                nameof(AccessProfileWriteRequest.Permissions),
                "The profile contains an empty or unsupported permission.");
        }

        return normalized;
    }

    private Task<bool> HasProfileName(
        string name,
        string? excludedId,
        CancellationToken cancellationToken)
    {
        var profiles = dbContext.AccessProfiles
            .Where(profile => profile.Name.ToLower() == name.ToLower());
        if (excludedId is not null)
        {
            profiles = profiles.Where(profile => profile.Id != excludedId);
        }

        return profiles.AnyAsync(cancellationToken);
    }

    private static AccessProfileDto ToDto(AccessProfile profile) =>
        new(
            profile.Id,
            profile.Name,
            profile.Description,
            profile.Permissions
                .Select(permission => permission.PermissionId)
                .OrderBy(permission => permission)
                .ToArray());
}
