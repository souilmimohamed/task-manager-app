namespace TaskManager.Api.Models;

public sealed class TaskLabelLink
{
    public required string TaskId { get; set; }

    public TaskItem Task { get; set; } = null!;

    public required string LabelId { get; set; }

    public TaskLabel Label { get; set; } = null!;
}
