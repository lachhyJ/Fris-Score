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
public class UserTeamsController : ControllerBase {
    private readonly FrisScoreDbContext _context;
    private readonly TeamAuthorizationService _teamAuth;

    public UserTeamsController(FrisScoreDbContext context, TeamAuthorizationService teamAuth) {
        _context = context;
        _teamAuth = teamAuth;
    }

    // Membership is the root of every other role check, so only a team's own
    // Coach/Admin may change who is on it.
    private async Task<bool> CanManageTeamAsync(int teamId) {
        var role = await _teamAuth.GetRoleForTeamAsync(User.GetUserId(), teamId);
        return role is UserRole.Coach or UserRole.Admin;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserTeamDto>>> GetUserTeams() {
        return await _context.UserTeams
            .Select(ut => new UserTeamDto(ut.Id, ut.UserId, ut.TeamId, ut.Role, ut.StartDate, ut.EndDate))
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<UserTeamDto>> GetUserTeam(int id) {
        var userTeam = await _context.UserTeams.FindAsync(id);
        if (userTeam == null) return NotFound();
        return new UserTeamDto(userTeam.Id, userTeam.UserId, userTeam.TeamId, userTeam.Role, userTeam.StartDate, userTeam.EndDate);
    }

    [HttpPost]
    public async Task<ActionResult<UserTeamDto>> CreateUserTeam(CreateUserTeamDto dto) {
        if (!await CanManageTeamAsync(dto.TeamId)) return Forbid();

        var userTeam = new UserTeam {
            UserId = dto.UserId,
            TeamId = dto.TeamId,
            Role = dto.Role,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate
        };
        _context.UserTeams.Add(userTeam);
        await _context.SaveChangesAsync();
        var result = new UserTeamDto(userTeam.Id, userTeam.UserId, userTeam.TeamId, userTeam.Role, userTeam.StartDate, userTeam.EndDate);
        return CreatedAtAction(nameof(GetUserTeam), new { id = userTeam.Id }, result);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<UserTeamDto>> UpdateUserTeam(int id, UpdateUserTeamDto dto) {
        var userTeam = await _context.UserTeams.FindAsync(id);
        if (userTeam == null) return NotFound();

        if (!await CanManageTeamAsync(userTeam.TeamId)) return Forbid();

        userTeam.Role = dto.Role;
        userTeam.EndDate = dto.EndDate;
        await _context.SaveChangesAsync();
        return new UserTeamDto(userTeam.Id, userTeam.UserId, userTeam.TeamId, userTeam.Role, userTeam.StartDate, userTeam.EndDate);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteUserTeam(int id) {
        var userTeam = await _context.UserTeams.FindAsync(id);
        if (userTeam == null) return NotFound();

        if (!await CanManageTeamAsync(userTeam.TeamId)) return Forbid();

        _context.UserTeams.Remove(userTeam);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
