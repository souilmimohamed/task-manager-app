namespace TaskManager.Api.Models;

public sealed class TaskLabel
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    public required string Name { get; set; }

    public required string Color { get; set; }

    public ICollection<TaskLabelLink> TaskLinks { get; set; } = [];
}
