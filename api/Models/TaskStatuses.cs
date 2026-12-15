namespace TaskManager.Api.Models;

public static class TaskStatuses
{
    public const string ToDo = "To Do";
    public const string InProgress = "In Progress";
    public const string Review = "Review";
    public const string Done = "Done";

    public static readonly string[] All = [ToDo, InProgress, Review, Done];
}
