using FrisScore.API.DTOs;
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

    public EventsController(FrisScoreDbContext context) {
        _context = context;
    }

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
        _context.Events.Remove(evt);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
