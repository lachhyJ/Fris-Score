using FrisScore.Core.Entities;

namespace FrisScore.API.DTOs;

public record UserTeamDto(int Id, int UserId, int TeamId, UserRole Role, DateOnly StartDate, DateOnly? EndDate);
public record CreateUserTeamDto(int UserId, int TeamId, UserRole Role, DateOnly StartDate, DateOnly? EndDate);
public record UpdateUserTeamDto(UserRole Role, DateOnly? EndDate);
