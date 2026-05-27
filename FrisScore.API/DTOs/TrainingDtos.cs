namespace FrisScore.API.DTOs;

public record TrainingDto(int EventId, string? Plan);
public record CreateTrainingDto(int EventId, string? Plan);
public record UpdateTrainingDto(string? Plan);
