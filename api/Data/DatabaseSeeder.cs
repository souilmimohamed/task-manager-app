using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TaskManager.Api.Models;

namespace TaskManager.Api.Data;

public sealed class DatabaseSeeder(
    AppDbContext dbContext,
    IPasswordHasher<UserAccount> passwordHasher,
    IConfiguration configuration)
{
    private static readonly string[] AdministratorPermissions =
    [
        "view-tasks",
        "create-tasks",
        "edit-tasks",
        "delete-tasks",
        "manage-users",
        "view-settings",
        "manage-settings",
    ];

    public async Task SeedAdminAsync(CancellationToken cancellationToken = default)
    {
        const string username = "admin";
        var existingAdmin = await dbContext.Users
            .SingleOrDefaultAsync(user => user.Username == username, cancellationToken);
        if (existingAdmin is not null)
        {
            if (!configuration.GetValue<bool>("SeedAdmin:ResetPassword"))
                return;

            existingAdmin.PasswordHash = passwordHasher.HashPassword(existingAdmin, GetSeedPassword());
            await dbContext.SaveChangesAsync(cancellationToken);
            return;
        }

        const string adminProfileId = "administrator";
        var profile = await dbContext.AccessProfiles
            .SingleOrDefaultAsync(item => item.Id == adminProfileId, cancellationToken);
        if (profile is null)
        {
            profile = new AccessProfile
            {
                Id = adminProfileId,
                Name = "Administrator",
                Description = "Full access to the workspace and settings.",
            };
            dbContext.AccessProfiles.Add(profile);
        }

        var existingPermissions = await dbContext.AccessProfilePermissions
            .Where(permission => permission.ProfileId == adminProfileId)
            .Select(permission => permission.PermissionId)
            .ToListAsync(cancellationToken);
        foreach (var permission in AdministratorPermissions.Except(existingPermissions))
        {
            dbContext.AccessProfilePermissions.Add(new AccessProfilePermission
            {
                ProfileId = adminProfileId,
                PermissionId = permission,
            });
        }

        var user = new UserAccount
        {
            Name = "Administrator",
            Username = username,
            Status = WorkspaceUserStatuses.Active,
            ProfileId = adminProfileId,
            PasswordHash = string.Empty,
        };
        user.PasswordHash = passwordHasher.HashPassword(user, GetSeedPassword());

        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private string GetSeedPassword()
    {
        var password = configuration["SeedAdmin:Password"];
        if (string.IsNullOrWhiteSpace(password) || password.Length < 16)
        {
            throw new InvalidOperationException(
                "Configure SeedAdmin:Password with a password of at least 16 characters before starting the API.");
        }

        return password;
    }
}
