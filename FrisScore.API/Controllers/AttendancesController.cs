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
public class AttendancesController : ControllerBase {
    private readonly FrisScoreDbContext _context;
    private readonly TeamAuthorizationService _teamAuth;

    public AttendancesController(FrisScoreDbContext context, TeamAuthorizationService teamAuth) {
        _context = context;
        _teamAuth = teamAuth;
    }

    // Projects an Attendance (with User joined) to the response DTO.
    private static readonly System.Linq.Expressions.Expression<Func<Attendance, AttendanceDto>> ToDto =
        a => new AttendanceDto(a.Id, a.EventId, a.UserId, a.Status, a.MarkedByUser, a.MarkedByCoach, a.User.Name);

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AttendanceDto>>> GetAttendances(
        [FromQuery] int? eventId, [FromQuery] int? userId) {
        var callerId = User.GetUserId();

        // Only rows for events on teams the caller is currently a member of.
        var query = _context.Attendances.Where(a => _context.UserTeams.Any(ut =>
            ut.UserId == callerId && ut.EndDate == null && ut.TeamId == a.Event.TeamId));

        if (eventId is not null) query = query.Where(a => a.EventId == eventId);
        if (userId is not null) query = query.Where(a => a.UserId == userId);
        return await query.Select(ToDto).ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<AttendanceDto>> GetAttendance(int id) {
        var dto = await _context.Attendances.Where(a => a.Id == id).Select(ToDto).FirstOrDefaultAsync();
        if (dto == null) return NotFound();
        return dto;
    }

    [HttpPost]
    public async Task<ActionResult<AttendanceDto>> CreateAttendance(CreateAttendanceDto dto) {
        var userId = User.GetUserId();

        // Caller must be on the event's team.
        var role = await _teamAuth.GetRoleForEventAsync(userId, dto.EventId);
        if (role is null) return Forbid();

        // Players mark only themselves; a Coach/Admin may also record a status for
        // any other member of that team (the manual override).
        var isSelf = dto.UserId == userId;
        var isCoach = role is UserRole.Coach or UserRole.Admin;
        if (!isSelf && !isCoach) return Forbid();

        // The player being marked has to be on the team too.
        if (!isSelf && await _teamAuth.GetRoleForEventAsync(dto.UserId, dto.EventId) is null)
            return Forbid();

        // Upsert: one row per (EventId, UserId) — re-marking updates the existing row.
        var existing = await _context.Attendances
            .FirstOrDefaultAsync(a => a.EventId == dto.EventId && a.UserId == dto.UserId);

        if (existing is not null) {
            existing.Status = dto.Status;
            existing.MarkedByUser = dto.MarkedByUser;
            existing.MarkedByCoach = dto.MarkedByCoach;
            await _context.SaveChangesAsync();
            return await GetAttendance(existing.Id);
        }

        var attendance = new Attendance {
            EventId = dto.EventId,
            UserId = dto.UserId,
            Status = dto.Status,
            MarkedByUser = dto.MarkedByUser,
            MarkedByCoach = dto.MarkedByCoach
        };
        _context.Attendances.Add(attendance);
        await _context.SaveChangesAsync();
        var result = await _context.Attendances.Where(a => a.Id == attendance.Id).Select(ToDto).FirstAsync();
        return CreatedAtAction(nameof(GetAttendance), new { id = attendance.Id }, result);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<AttendanceDto>> UpdateAttendance(int id, UpdateAttendanceDto dto) {
        var attendance = await _context.Attendances.FindAsync(id);
        if (attendance == null) return NotFound();

        var userId = User.GetUserId();
        var isOwner = attendance.UserId == userId;
        var role = await _teamAuth.GetRoleForEventAsync(userId, attendance.EventId);
        var isCoach = role is UserRole.Coach or UserRole.Admin;

        if (!isOwner && !isCoach) return Forbid();

        attendance.Status = dto.Status;
        attendance.MarkedByUser = dto.MarkedByUser;
        attendance.MarkedByCoach = dto.MarkedByCoach;
        await _context.SaveChangesAsync();
        return await _context.Attendances.Where(a => a.Id == id).Select(ToDto).FirstAsync();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteAttendance(int id) {
        var attendance = await _context.Attendances.FindAsync(id);
        if (attendance == null) return NotFound();

        var userId = User.GetUserId();
        var isOwner = attendance.UserId == userId;
        var role = await _teamAuth.GetRoleForEventAsync(userId, attendance.EventId);
        var isCoach = role is UserRole.Coach or UserRole.Admin;

        if (!isOwner && !isCoach) return Forbid();

        _context.Attendances.Remove(attendance);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
