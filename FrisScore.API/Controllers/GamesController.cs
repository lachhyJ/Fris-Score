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
public class GamesController : ControllerBase {
    private readonly FrisScoreDbContext _context;

    public GamesController(FrisScoreDbContext context) {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<GameDto>>> GetGames() {
        return await _context.Games
            .Select(g => new GameDto(g.EventId, g.TournamentTeamId, g.Opponent, g.TimeCap, g.ScoreCap))
            .ToListAsync();
    }

    [HttpGet("{eventId}")]
    public async Task<ActionResult<GameDto>> GetGame(int eventId) {
        var game = await _context.Games.FindAsync(eventId);
        if (game == null) return NotFound();
        return new GameDto(game.EventId, game.TournamentTeamId, game.Opponent, game.TimeCap, game.ScoreCap);
    }

    [HttpPost]
    public async Task<ActionResult<GameDto>> CreateGame(CreateGameDto dto) {
        var game = new Game {
            EventId = dto.EventId,
            TournamentTeamId = dto.TournamentTeamId,
            Opponent = dto.Opponent,
            TimeCap = dto.TimeCap,
            ScoreCap = dto.ScoreCap
        };
        _context.Games.Add(game);
        await _context.SaveChangesAsync();
        var result = new GameDto(game.EventId, game.TournamentTeamId, game.Opponent, game.TimeCap, game.ScoreCap);
        return CreatedAtAction(nameof(GetGame), new { eventId = game.EventId }, result);
    }

    [HttpPut("{eventId}")]
    public async Task<ActionResult<GameDto>> UpdateGame(int eventId, UpdateGameDto dto) {
        var game = await _context.Games.FindAsync(eventId);
        if (game == null) return NotFound();
        game.Opponent = dto.Opponent;
        game.TimeCap = dto.TimeCap;
        game.ScoreCap = dto.ScoreCap;
        await _context.SaveChangesAsync();
        return new GameDto(game.EventId, game.TournamentTeamId, game.Opponent, game.TimeCap, game.ScoreCap);
    }

    [HttpDelete("{eventId}")]
    public async Task<IActionResult> DeleteGame(int eventId) {
        var game = await _context.Games.FindAsync(eventId);
        if (game == null) return NotFound();
        _context.Games.Remove(game);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
