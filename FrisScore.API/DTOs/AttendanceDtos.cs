using FrisScore.Core.Entities;

namespace FrisScore.API.DTOs;

public record AttendanceDto(int Id, int EventId, int UserId, AttendanceStatus Status, bool MarkedByUser, bool MarkedByCoach, string UserName);
public record CreateAttendanceDto(int EventId, int UserId, AttendanceStatus Status, bool MarkedByUser, bool MarkedByCoach);
public record UpdateAttendanceDto(AttendanceStatus Status, bool MarkedByUser, bool MarkedByCoach);
