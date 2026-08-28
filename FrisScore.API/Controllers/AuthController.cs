using FrisScore.API.DTOs;
using FrisScore.API.Services;
using FrisScore.Core.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace FrisScore.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase {
    private readonly UserManager<User> _userManager;
    private readonly JwtService _jwtService;

    public AuthController(UserManager<User> userManager, JwtService jwtService) {
        _userManager = userManager;
        _jwtService = jwtService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto dto) {
        var user = new User {
            Name = dto.Name,
            Email = dto.Email,
            UserName = dto.Email,
        };

        var result = await _userManager.CreateAsync(user, dto.Password);

        if (!result.Succeeded)
            return BadRequest(result.Errors.Select(e => e.Description));

        var token = await _jwtService.GenerateTokenAsync(user);
        return Ok(new AuthResponseDto(token, user.Id, user.Name, user.Email!));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto dto) {
        var user = await _userManager.FindByEmailAsync(dto.Email);

        if (user is null || !await _userManager.CheckPasswordAsync(user, dto.Password))
            return Unauthorized("Invalid email or password.");

        var token = await _jwtService.GenerateTokenAsync(user);
        return Ok(new AuthResponseDto(token, user.Id, user.Name, user.Email!));
    }
}
