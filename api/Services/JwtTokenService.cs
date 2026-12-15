using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using TaskManager.Api.Models;

namespace TaskManager.Api.Services;

public sealed class JwtTokenService(IConfiguration configuration)
{
    public AuthResponse CreateToken(UserAccount user, IReadOnlyCollection<string> permissions)
    {
        var minutes = configuration.GetValue<int?>("Jwt:AccessTokenMinutes") ?? 60;
        if (minutes is < 1 or > 1440)
        {
            throw new InvalidOperationException("JWT access-token lifetime must be between 1 and 1440 minutes.");
        }

        var expiresAt = DateTime.UtcNow.AddMinutes(minutes);
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.PreferredUsername, user.Username),
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim("profileId", user.ProfileId ?? string.Empty),
        };
        claims = claims.Concat(permissions.Select(permission => new Claim("permission", permission))).ToArray();
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
            configuration["Jwt:Key"] ?? throw new InvalidOperationException("The JWT signing key is not configured.")));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: configuration["Jwt:Issuer"],
            audience: configuration["Jwt:Audience"],
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        var access = new AuthAccess(
            user.Id,
            user.Name,
            user.Username,
            user.ProfileId,
            user.Profile?.Name,
            permissions.ToArray());
        return new AuthResponse(new JwtSecurityTokenHandler().WriteToken(token), expiresAt, access);
    }
}
