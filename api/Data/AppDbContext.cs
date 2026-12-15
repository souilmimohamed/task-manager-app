using Microsoft.EntityFrameworkCore;
using TaskManager.Api.Models;

namespace TaskManager.Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<UserAccount> Users => Set<UserAccount>();
    public DbSet<AccessProfile> AccessProfiles => Set<AccessProfile>();
    public DbSet<AccessProfilePermission> AccessProfilePermissions => Set<AccessProfilePermission>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<TaskLabel> TaskLabels => Set<TaskLabel>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<TaskLabelLink> TaskLabelsOnTasks => Set<TaskLabelLink>();
    public DbSet<TaskSubtask> Subtasks => Set<TaskSubtask>();
    public DbSet<TaskComment> TaskComments => Set<TaskComment>();
    public DbSet<TaskActivity> TaskActivities => Set<TaskActivity>();
    public DbSet<TaskNotification> TaskNotifications => Set<TaskNotification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<UserAccount>(entity =>
        {
            entity.ToTable("Users", table => table.HasCheckConstraint(
                "CK_Users_Status",
                $"[Status] IN ('{WorkspaceUserStatuses.Active}', '{WorkspaceUserStatuses.Invited}')"));
            entity.HasKey(user => user.Id);
            entity.Property(user => user.Id).HasMaxLength(32);
            entity.Property(user => user.Name).HasMaxLength(160).IsRequired();
            entity.Property(user => user.Username).HasMaxLength(64).IsRequired();
            entity.HasIndex(user => user.Username).IsUnique();
            entity.Property(user => user.Status).HasMaxLength(16).IsRequired();
            entity.HasOne(user => user.Profile)
                .WithMany(profile => profile.Users)
                .HasForeignKey(user => user.ProfileId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<AccessProfile>(entity =>
        {
            entity.HasKey(profile => profile.Id);
            entity.Property(profile => profile.Id).HasMaxLength(32);
            entity.Property(profile => profile.Name).HasMaxLength(100).IsRequired();
            entity.Property(profile => profile.Description).HasMaxLength(500).IsRequired();
            entity.HasMany(profile => profile.Permissions)
                .WithOne(permission => permission.Profile)
                .HasForeignKey(permission => permission.ProfileId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<AccessProfilePermission>(entity =>
        {
            entity.HasKey(permission => new { permission.ProfileId, permission.PermissionId });
            entity.Property(permission => permission.ProfileId).HasMaxLength(32);
            entity.Property(permission => permission.PermissionId).HasMaxLength(64);
        });

        modelBuilder.Entity<Project>(entity =>
        {
            entity.HasKey(project => project.Id);
            entity.Property(project => project.Id).HasMaxLength(32);
            entity.Property(project => project.Name).HasMaxLength(120).IsRequired();
            entity.Property(project => project.Color).HasMaxLength(32).IsRequired();
            entity.HasMany(project => project.Tasks)
                .WithOne(task => task.Project)
                .HasForeignKey(task => task.ProjectId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<TaskLabel>(entity =>
        {
            entity.HasKey(label => label.Id);
            entity.Property(label => label.Id).HasMaxLength(32);
            entity.Property(label => label.Name).HasMaxLength(80).IsRequired();
            entity.Property(label => label.Color).HasMaxLength(32).IsRequired();
        });

        modelBuilder.Entity<TaskItem>(entity =>
        {
            entity.ToTable("Tasks", table => table.HasCheckConstraint(
                "CK_Tasks_Status",
                $"[Status] IN ('{TaskStatuses.ToDo}', '{TaskStatuses.InProgress}', '{TaskStatuses.Review}', '{TaskStatuses.Done}')"));
            entity.HasKey(task => task.Id);
            entity.Property(task => task.Id).HasMaxLength(32);
            entity.Property(task => task.Title).HasMaxLength(200).IsRequired();
            entity.Property(task => task.Description).IsRequired();
            entity.Property(task => task.Status).HasMaxLength(24).IsRequired();
            entity.Property(task => task.Color).HasMaxLength(32).IsRequired();
            entity.HasIndex(task => task.Status);
            entity.HasIndex(task => task.DueDate);
            entity.HasOne(task => task.Assignee)
                .WithMany(user => user.AssignedTasks)
                .HasForeignKey(task => task.AssigneeId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<TaskLabelLink>(entity =>
        {
            entity.HasKey(link => new { link.TaskId, link.LabelId });
            entity.Property(link => link.TaskId).HasMaxLength(32);
            entity.Property(link => link.LabelId).HasMaxLength(32);
            entity.HasOne(link => link.Task)
                .WithMany(task => task.LabelLinks)
                .HasForeignKey(link => link.TaskId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(link => link.Label)
                .WithMany(label => label.TaskLinks)
                .HasForeignKey(link => link.LabelId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<TaskSubtask>(entity =>
        {
            entity.HasKey(subtask => subtask.Id);
            entity.Property(subtask => subtask.Id).HasMaxLength(32);
            entity.Property(subtask => subtask.Title).HasMaxLength(200).IsRequired();
            entity.HasOne(subtask => subtask.Task)
                .WithMany(task => task.Subtasks)
                .HasForeignKey(subtask => subtask.TaskId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<TaskComment>(entity =>
        {
            entity.HasKey(comment => comment.Id);
            entity.Property(comment => comment.Id).HasMaxLength(32);
            entity.Property(comment => comment.AuthorName).HasMaxLength(160).IsRequired();
            entity.Property(comment => comment.Message).IsRequired();
            entity.HasIndex(comment => new { comment.TaskId, comment.CreatedAt });
            entity.HasOne(comment => comment.Task)
                .WithMany(task => task.Comments)
                .HasForeignKey(comment => comment.TaskId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(comment => comment.Author)
                .WithMany(user => user.Comments)
                .HasForeignKey(comment => comment.AuthorUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<TaskActivity>(entity =>
        {
            entity.HasKey(activity => activity.Id);
            entity.Property(activity => activity.Id).HasMaxLength(32);
            entity.Property(activity => activity.Action).HasMaxLength(500).IsRequired();
            entity.Property(activity => activity.ActorName).HasMaxLength(160).IsRequired();
            entity.HasIndex(activity => new { activity.TaskId, activity.CreatedAt });
            entity.HasOne(activity => activity.Task)
                .WithMany(task => task.ActivityEntries)
                .HasForeignKey(activity => activity.TaskId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne(activity => activity.Actor)
                .WithMany(user => user.ActivityEntries)
                .HasForeignKey(activity => activity.ActorUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<TaskNotification>(entity =>
        {
            entity.HasKey(notification => notification.Id);
            entity.Property(notification => notification.Id).HasMaxLength(32);
            entity.Property(notification => notification.Title).HasMaxLength(160).IsRequired();
            entity.Property(notification => notification.Message).HasMaxLength(1000).IsRequired();
            entity.HasIndex(notification => new
            {
                notification.UserId,
                notification.IsRead,
                notification.CreatedAt,
            });
            entity.HasOne(notification => notification.User)
                .WithMany(user => user.Notifications)
                .HasForeignKey(notification => notification.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(notification => notification.Task)
                .WithMany(task => task.Notifications)
                .HasForeignKey(notification => notification.TaskId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}
