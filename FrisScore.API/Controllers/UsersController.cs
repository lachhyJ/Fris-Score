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
public class UsersController : ControllerBase {
    private readonly FrisScoreDbContext _context;

    public UsersController(FrisScoreDbContext context) {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserDto>>> GetUsers() {
        return await _context.Users
            .Select(u => new UserDto(u.Id, u.Name))
            .ToListAsync();
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<UserDto>> GetUser(int id) {
        var user = await _context.Users.FindAsync(id);
        if (user == null) return NotFound();
        return new UserDto(user.Id, user.Name);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<UserDto>> UpdateUser(int id, UpdateUserDto dto) {
        var user = await _context.Users.FindAsync(id);
        if (user == null) return NotFound();
        user.Name = dto.Name;
        await _context.SaveChangesAsync();
        return new UserDto(user.Id, user.Name);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteUser(int id) {
        var user = await _context.Users.FindAsync(id);
        if (user == null) return NotFound();
        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
