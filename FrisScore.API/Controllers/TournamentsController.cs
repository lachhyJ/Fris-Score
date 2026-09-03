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
public class TournamentsController : ControllerBase {
    private readonly FrisScoreDbContext _context;
    private readonly TeamAuthorizationService _teamAuth;

    public TournamentsController(FrisScoreDbContext context, TeamAuthorizationService teamAuth) {
        _context = context;
        _teamAuth = teamAuth;
    }

    // Tournaments are global rather than team-owned, so the check is "is this user an
    // organiser on any team", not "on team X".
    private Task<bool> IsOrganiserAsync() =>
        _teamAuth.HasRoleOnAnyTeamAsync(User.GetUserId(), UserRole.TeamManager, UserRole.Admin);

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TournamentDto>>> GetTournaments() {
        return await _context.Tournaments
            .Select(t => new TournamentDto(t.Id, t.Name, t.Location, t.StartDate, t.EndDate))
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<TournamentDto>> GetTournament(int id) {
        var tournament = await _context.Tournaments.FindAsync(id);
        if (tournament == null) return NotFound();
        return new TournamentDto(tournament.Id, tournament.Name, tournament.Location, tournament.StartDate, tournament.EndDate);
    }

    [HttpPost]
    public async Task<ActionResult<TournamentDto>> CreateTournament(CreateTournamentDto dto) {
        if (!await IsOrganiserAsync()) return Forbid();

        var tournament = new Tournament {
            Name = dto.Name,
            Location = dto.Location,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate
        };
        _context.Tournaments.Add(tournament);
        await _context.SaveChangesAsync();
        var result = new TournamentDto(tournament.Id, tournament.Name, tournament.Location, tournament.StartDate, tournament.EndDate);
        return CreatedAtAction(nameof(GetTournament), new { id = tournament.Id }, result);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<TournamentDto>> UpdateTournament(int id, UpdateTournamentDto dto) {
        var tournament = await _context.Tournaments.FindAsync(id);
        if (tournament == null) return NotFound();

        if (!await IsOrganiserAsync()) return Forbid();

        tournament.Name = dto.Name;
        tournament.Location = dto.Location;
        tournament.StartDate = dto.StartDate;
        tournament.EndDate = dto.EndDate;
        await _context.SaveChangesAsync();
        return new TournamentDto(tournament.Id, tournament.Name, tournament.Location, tournament.StartDate, tournament.EndDate);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTournament(int id) {
        var tournament = await _context.Tournaments.FindAsync(id);
        if (tournament == null) return NotFound();

        if (!await IsOrganiserAsync()) return Forbid();

        _context.Tournaments.Remove(tournament);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
