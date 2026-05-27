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

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AttendanceDto>>> GetAttendances() {
        return await _context.Attendances
            .Select(a => new AttendanceDto(a.Id, a.EventId, a.UserId, a.Status, a.MarkedByUser, a.MarkedByCoach))
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<AttendanceDto>> GetAttendance(int id) {
        var attendance = await _context.Attendances.FindAsync(id);
        if (attendance == null) return NotFound();
        return new AttendanceDto(attendance.Id, attendance.EventId, attendance.UserId, attendance.Status, attendance.MarkedByUser, attendance.MarkedByCoach);
    }

    [HttpPost]
    public async Task<ActionResult<AttendanceDto>> CreateAttendance(CreateAttendanceDto dto) {
        var userId = User.GetUserId();

        // Users can only mark their own attendance
        if (dto.UserId != userId) return Forbid();

        // Must be a member of the team
        var role = await _teamAuth.GetRoleForEventAsync(userId, dto.EventId);
        if (role is null) return Forbid();

        var attendance = new Attendance {
            EventId = dto.EventId,
            UserId = dto.UserId,
            Status = dto.Status,
            MarkedByUser = dto.MarkedByUser,
            MarkedByCoach = dto.MarkedByCoach
        };
        _context.Attendances.Add(attendance);
        await _context.SaveChangesAsync();
        var result = new AttendanceDto(attendance.Id, attendance.EventId, attendance.UserId, attendance.Status, attendance.MarkedByUser, attendance.MarkedByCoach);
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
        return new AttendanceDto(attendance.Id, attendance.EventId, attendance.UserId, attendance.Status, attendance.MarkedByUser, attendance.MarkedByCoach);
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
