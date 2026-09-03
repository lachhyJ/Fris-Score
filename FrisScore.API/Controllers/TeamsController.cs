using FrisScore.API.DTOs;
using FrisScore.API.Extensions;
using FrisScore.Core.Data;
using FrisScore.Core.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FrisScore.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class TeamsController : ControllerBase {
    private readonly FrisScoreDbContext _context;

    public TeamsController(FrisScoreDbContext context) {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TeamDto>>> GetTeams() {
        return await _context.Teams
            .Select(t => new TeamDto(t.Id, t.Name))
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<TeamDto>> GetTeam(int id) {
        var team = await _context.Teams.FindAsync(id);
        if (team == null) return NotFound();
        return new TeamDto(team.Id, team.Name);
    }

    // Creating a team also makes the creator its Coach. Without this, guarding
    // UserTeams writes to a team's own Coach/Admin would leave a new team with no
    // one able to add members to it.
    [HttpPost]
    public async Task<ActionResult<TeamDto>> CreateTeam(CreateTeamDto dto) {
        var team = new Team { Name = dto.Name };
        _context.Teams.Add(team);

        _context.UserTeams.Add(new UserTeam {
            Team = team,
            UserId = User.GetUserId(),
            Role = UserRole.Coach,
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow),
        });

        await _context.SaveChangesAsync();
        var result = new TeamDto(team.Id, team.Name);
        return CreatedAtAction(nameof(GetTeam), new { id = team.Id }, result);
    }
}
