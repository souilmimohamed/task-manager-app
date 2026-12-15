namespace TaskManager.Api.Models.DTOs;

public sealed record TaskCommentDto(
    string Id,
    string TaskId,
    string Author,
    string Message,
    DateTimeOffset CreatedAt);

public sealed class AddTaskCommentRequest
{
    [System.ComponentModel.DataAnnotations.Required]
    [System.ComponentModel.DataAnnotations.StringLength(4000)]
    public required string Message { get; init; }
}

public sealed record ActivityEntryDto(
    string Id,
    string? TaskId,
    string Action,
    string Actor,
    DateTimeOffset CreatedAt);

public sealed record NotificationDto(
    string Id,
    string Title,
    string Message,
    string? TaskId,
    DateTimeOffset CreatedAt,
    bool Read);
