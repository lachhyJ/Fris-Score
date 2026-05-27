namespace FrisScore.API.DTOs;

public record TournamentDto(int Id, string Name, string Location, DateOnly StartDate, DateOnly EndDate);
public record CreateTournamentDto(string Name, string Location, DateOnly StartDate, DateOnly EndDate);
public record UpdateTournamentDto(string Name, string Location, DateOnly StartDate, DateOnly EndDate);
