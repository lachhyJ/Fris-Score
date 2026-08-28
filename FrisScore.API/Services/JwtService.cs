using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FrisScore.Core.Data;
using FrisScore.Core.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace FrisScore.API.Services;

public class JwtService {
    private readonly IConfiguration _config;
    private readonly FrisScoreDbContext _context;

    public JwtService(IConfiguration config, FrisScoreDbContext context) {
        _config = config;
        _context = context;
    }

    // The "roles" claim is a coarse, UI-only convenience — the distinct roles the user
    // holds on any active team. Real authorization stays server-side and per-team via
    // TeamAuthorizationService; a 7-day token means this claim can be stale.
    public async Task<string> GenerateTokenAsync(User user) {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var roles = await _context.UserTeams
            .Where(ut => ut.UserId == user.Id && ut.EndDate == null)
            .Select(ut => ut.Role)
            .Distinct()
            .ToListAsync();

        var claims = new List<Claim> {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email!),
            new Claim("name", user.Name),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
        };

        foreach (var role in roles)
            claims.Add(new Claim("roles", role.ToString()));

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
