using FrisScore.Core.Entities;

namespace FrisScore.API.DTOs;

public record EventDto(int Id, int TeamId, DateTime StartTime, DateTime EndTime, string Title, EventType Type);
public record CreateEventDto(int TeamId, DateTime StartTime, DateTime EndTime, string Title, EventType Type);
public record UpdateEventDto(DateTime StartTime, DateTime EndTime, string Title);
