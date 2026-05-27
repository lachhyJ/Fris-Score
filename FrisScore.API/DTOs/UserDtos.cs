namespace FrisScore.API.DTOs;

public record UserDto(int Id, string Name);
public record CreateUserDto(string Name);
public record UpdateUserDto(string Name);
