using FrisScore.Core.Data;
using FrisScore.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace FrisScore.API.Services;

public class TeamAuthorizationService {
    private readonly FrisScoreDbContext _context;

    public TeamAuthorizationService(FrisScoreDbContext context) {
        _context = context;
    }

    public async Task<UserRole?> GetRoleForTeamAsync(int userId, int teamId) {
        var membership = await _context.UserTeams
            .FirstOrDefaultAsync(ut => ut.UserId == userId && ut.TeamId == teamId && ut.EndDate == null);
        return membership?.Role;
    }

    // "Is this user an organiser somewhere" — for globally-scoped entities like
    // Tournament that aren't owned by any one team.
    public async Task<bool> HasRoleOnAnyTeamAsync(int userId, params UserRole[] roles) {
        return await _context.UserTeams
            .AnyAsync(ut => ut.UserId == userId && ut.EndDate == null && roles.Contains(ut.Role));
    }

    public async Task<UserRole?> GetRoleForEventAsync(int userId, int eventId) {
        var teamId = await _context.Events
            .Where(e => e.Id == eventId)
            .Select(e => (int?)e.TeamId)
            .FirstOrDefaultAsync();

        if (teamId is null) return null;

        return await GetRoleForTeamAsync(userId, teamId.Value);
    }
}
