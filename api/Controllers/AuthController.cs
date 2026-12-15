using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskManager.Api.Data;
using TaskManager.Api.Models;
using TaskManager.Api.Services;

namespace TaskManager.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    AppDbContext dbContext,
    IPasswordHasher<UserAccount> passwordHasher,
    JwtTokenService tokenService) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(
        RegisterRequest request,
        CancellationToken cancellationToken)
    {
        var username = request.Username.Trim().ToLowerInvariant();
        if (await dbContext.Users.AnyAsync(user => user.Username == username, cancellationToken))
        {
            return Conflict(new ProblemDetails { Title = "An account with this username already exists." });
        }

        var user = new UserAccount
        {
            Name = username,
            Username = username,
            PasswordHash = string.Empty,
        };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(cancellationToken);

        return Ok(tokenService.CreateToken(user, []));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(
        LoginRequest request,
        CancellationToken cancellationToken)
    {
        var username = request.Username.Trim().ToLowerInvariant();
        var user = await dbContext.Users.SingleOrDefaultAsync(
            candidate => candidate.Username == username,
            cancellationToken);
        if (user is null || user.PasswordHash is null || user.Status != WorkspaceUserStatuses.Active)
        {
            return Unauthorized(new ProblemDetails { Title = "Invalid username or password." });
        }

        var verification = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verification == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new ProblemDetails { Title = "Invalid username or password." });
        }

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        await dbContext.Entry(user).Reference(candidate => candidate.Profile).Query()
            .Include(profile => profile.Permissions)
            .LoadAsync(cancellationToken);
        var permissions = user.Profile?.Permissions
            .Select(permission => permission.PermissionId)
            .ToArray() ?? [];

        return Ok(tokenService.CreateToken(user, permissions));
    }

    [Authorize]
    [HttpGet("me")]
    public IActionResult Me() => Ok(new
    {
        Id = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value,
        Username = User.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.PreferredUsername)?.Value,
    });
}
