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
public class TrainingsController : ControllerBase {
    private readonly FrisScoreDbContext _context;
    private readonly TeamAuthorizationService _teamAuth;

    public TrainingsController(FrisScoreDbContext context, TeamAuthorizationService teamAuth) {
        _context = context;
        _teamAuth = teamAuth;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TrainingDto>>> GetTrainings() {
        return await _context.Trainings
            .Select(t => new TrainingDto(t.EventId, t.Plan))
            .ToListAsync();
    }

    [HttpGet("{eventId}")]
    public async Task<ActionResult<TrainingDto>> GetTraining(int eventId) {
        var training = await _context.Trainings.FindAsync(eventId);
        if (training == null) return NotFound();
        return new TrainingDto(training.EventId, training.Plan);
    }

    [HttpPost]
    public async Task<ActionResult<TrainingDto>> CreateTraining(CreateTrainingDto dto) {
        var role = await _teamAuth.GetRoleForEventAsync(User.GetUserId(), dto.EventId);
        if (role is not (UserRole.Coach or UserRole.Admin))
            return Forbid();

        var training = new Training { EventId = dto.EventId, Plan = dto.Plan };
        _context.Trainings.Add(training);
        await _context.SaveChangesAsync();
        var result = new TrainingDto(training.EventId, training.Plan);
        return CreatedAtAction(nameof(GetTraining), new { eventId = training.EventId }, result);
    }

    [HttpPut("{eventId}")]
    public async Task<ActionResult<TrainingDto>> UpdateTraining(int eventId, UpdateTrainingDto dto) {
        var training = await _context.Trainings.FindAsync(eventId);
        if (training == null) return NotFound();

        var role = await _teamAuth.GetRoleForEventAsync(User.GetUserId(), eventId);
        if (role is not (UserRole.Coach or UserRole.Admin))
            return Forbid();

        training.Plan = dto.Plan;
        await _context.SaveChangesAsync();
        return new TrainingDto(training.EventId, training.Plan);
    }

    [HttpDelete("{eventId}")]
    public async Task<IActionResult> DeleteTraining(int eventId) {
        var training = await _context.Trainings.FindAsync(eventId);
        if (training == null) return NotFound();

        var role = await _teamAuth.GetRoleForEventAsync(User.GetUserId(), eventId);
        if (role is not (UserRole.Coach or UserRole.Admin))
            return Forbid();

        _context.Trainings.Remove(training);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
