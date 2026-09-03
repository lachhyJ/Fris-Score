using FrisScore.API.DTOs;
using FrisScore.API.Extensions;
using FrisScore.API.Services;
using FrisScore.Core.Data;
using FrisScore.Core.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FrisScore.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class TournamentTeamsController : ControllerBase {
    private readonly FrisScoreDbContext _context;
    private readonly TeamAuthorizationService _teamAuth;

    public TournamentTeamsController(FrisScoreDbContext context, TeamAuthorizationService teamAuth) {
        _context = context;
        _teamAuth = teamAuth;
    }

    // Entering a team into a tournament is that team's manager's call.
    private async Task<bool> CanEnterTeamAsync(int teamId) {
        var role = await _teamAuth.GetRoleForTeamAsync(User.GetUserId(), teamId);
        return role is UserRole.TeamManager or UserRole.Admin;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TournamentTeamDto>>> GetTournamentTeams() {
        return await _context.TournamentTeams
            .Select(tt => new TournamentTeamDto(tt.Id, tt.TournamentId, tt.TeamId))
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<TournamentTeamDto>> GetTournamentTeam(int id) {
        var tt = await _context.TournamentTeams.FindAsync(id);
        if (tt == null) return NotFound();
        return new TournamentTeamDto(tt.Id, tt.TournamentId, tt.TeamId);
    }

    [HttpPost]
    public async Task<ActionResult<TournamentTeamDto>> CreateTournamentTeam(CreateTournamentTeamDto dto) {
        if (!await CanEnterTeamAsync(dto.TeamId)) return Forbid();

        var tt = new TournamentTeam {
            TournamentId = dto.TournamentId,
            TeamId = dto.TeamId
        };
        _context.TournamentTeams.Add(tt);
        await _context.SaveChangesAsync();
        var result = new TournamentTeamDto(tt.Id, tt.TournamentId, tt.TeamId);
        return CreatedAtAction(nameof(GetTournamentTeam), new { id = tt.Id }, result);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTournamentTeam(int id) {
        var tt = await _context.TournamentTeams.FindAsync(id);
        if (tt == null) return NotFound();

        if (!await CanEnterTeamAsync(tt.TeamId)) return Forbid();

        _context.TournamentTeams.Remove(tt);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
