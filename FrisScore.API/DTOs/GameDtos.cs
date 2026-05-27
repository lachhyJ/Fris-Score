namespace FrisScore.API.DTOs;

public record GameDto(int EventId, int TournamentTeamId, string Opponent, int? TimeCap, int? ScoreCap);
public record CreateGameDto(int EventId, int TournamentTeamId, string Opponent, int? TimeCap, int? ScoreCap);
public record UpdateGameDto(string Opponent, int? TimeCap, int? ScoreCap);
