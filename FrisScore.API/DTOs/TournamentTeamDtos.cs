namespace FrisScore.API.DTOs;

public record TournamentTeamDto(int Id, int TournamentId, int TeamId);
public record CreateTournamentTeamDto(int TournamentId, int TeamId);
