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
public class EventsController : ControllerBase {
    private readonly FrisScoreDbContext _context;
    private readonly TeamAuthorizationService _teamAuth;

    public EventsController(FrisScoreDbContext context, TeamAuthorizationService teamAuth) {
        _context = context;
        _teamAuth = teamAuth;
    }

    // Roles allowed to put events on a team's calendar. Trainings are Coach-owned and
    // games are TeamManager-owned, so the shared Event write path admits either.
    private static bool CanOrganise(UserRole? role) =>
        role is UserRole.Coach or UserRole.TeamManager or UserRole.Admin;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<EventDto>>> GetEvents() {
        return await _context.Events
            .Select(e => new EventDto(e.Id, e.TeamId, e.StartTime, e.EndTime, e.Title, e.Type))
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<EventDto>> GetEvent(int id) {
        var evt = await _context.Events.FindAsync(id);
        if (evt == null) return NotFound();
        return new EventDto(evt.Id, evt.TeamId, evt.StartTime, evt.EndTime, evt.Title, evt.Type);
    }

    [HttpPost]
    public async Task<ActionResult<EventDto>> CreateEvent(CreateEventDto dto) {
        var role = await _teamAuth.GetRoleForTeamAsync(User.GetUserId(), dto.TeamId);
        if (!CanOrganise(role)) return Forbid();

        var evt = new Event {
            TeamId = dto.TeamId,
            StartTime = dto.StartTime,
            EndTime = dto.EndTime,
            Title = dto.Title,
            Type = dto.Type
        };
        _context.Events.Add(evt);
        await _context.SaveChangesAsync();
        var result = new EventDto(evt.Id, evt.TeamId, evt.StartTime, evt.EndTime, evt.Title, evt.Type);
        return CreatedAtAction(nameof(GetEvent), new { id = evt.Id }, result);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<EventDto>> UpdateEvent(int id, UpdateEventDto dto) {
        var evt = await _context.Events.FindAsync(id);
        if (evt == null) return NotFound();

        var role = await _teamAuth.GetRoleForEventAsync(User.GetUserId(), id);
        if (!CanOrganise(role)) return Forbid();

        evt.StartTime = dto.StartTime;
        evt.EndTime = dto.EndTime;
        evt.Title = dto.Title;
        await _context.SaveChangesAsync();
        return new EventDto(evt.Id, evt.TeamId, evt.StartTime, evt.EndTime, evt.Title, evt.Type);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteEvent(int id) {
        var evt = await _context.Events.FindAsync(id);
        if (evt == null) return NotFound();

        var role = await _teamAuth.GetRoleForEventAsync(User.GetUserId(), id);
        if (!CanOrganise(role)) return Forbid();

        _context.Events.Remove(evt);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
