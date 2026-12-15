using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TaskManager.Api.Migrations
{
    /// <inheritdoc />
    public partial class SeedStarterProjectsAndLabels : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF NOT EXISTS (SELECT 1 FROM [TaskLabels] WHERE [Id] = N'feature' OR LOWER([Name]) = N'feature')
                    INSERT INTO [TaskLabels] ([Id], [Name], [Color]) VALUES (N'feature', N'Feature', N'#7057e8');
                IF NOT EXISTS (SELECT 1 FROM [TaskLabels] WHERE [Id] = N'bug' OR LOWER([Name]) = N'bug')
                    INSERT INTO [TaskLabels] ([Id], [Name], [Color]) VALUES (N'bug', N'Bug', N'#ff8b38');
                IF NOT EXISTS (SELECT 1 FROM [TaskLabels] WHERE [Id] = N'work' OR LOWER([Name]) = N'work')
                    INSERT INTO [TaskLabels] ([Id], [Name], [Color]) VALUES (N'work', N'Work', N'#3980f6');
                IF NOT EXISTS (SELECT 1 FROM [TaskLabels] WHERE [Id] = N'personal' OR LOWER([Name]) = N'personal')
                    INSERT INTO [TaskLabels] ([Id], [Name], [Color]) VALUES (N'personal', N'Personal', N'#32a852');
                IF NOT EXISTS (SELECT 1 FROM [TaskLabels] WHERE [Id] = N'high-priority' OR LOWER([Name]) = N'high priority')
                    INSERT INTO [TaskLabels] ([Id], [Name], [Color]) VALUES (N'high-priority', N'High Priority', N'#ef5962');
                IF NOT EXISTS (SELECT 1 FROM [TaskLabels] WHERE [Id] = N'ui' OR LOWER([Name]) = N'ui')
                    INSERT INTO [TaskLabels] ([Id], [Name], [Color]) VALUES (N'ui', N'UI', N'#19a6ad');

                IF NOT EXISTS (SELECT 1 FROM [Projects] WHERE [Id] = N'website-redesign' OR LOWER([Name]) = N'website redesign')
                    INSERT INTO [Projects] ([Id], [Name], [Color]) VALUES (N'website-redesign', N'Website Redesign', N'#7057e8');
                IF NOT EXISTS (SELECT 1 FROM [Projects] WHERE [Id] = N'mobile-app' OR LOWER([Name]) = N'mobile app')
                    INSERT INTO [Projects] ([Id], [Name], [Color]) VALUES (N'mobile-app', N'Mobile App', N'#3980f6');
                IF NOT EXISTS (SELECT 1 FROM [Projects] WHERE [Id] = N'data-platform' OR LOWER([Name]) = N'data platform')
                    INSERT INTO [Projects] ([Id], [Name], [Color]) VALUES (N'data-platform', N'Data Platform', N'#ff8b38');
                IF NOT EXISTS (SELECT 1 FROM [Projects] WHERE [Id] = N'team-operations' OR LOWER([Name]) = N'team operations')
                    INSERT INTO [Projects] ([Id], [Name], [Color]) VALUES (N'team-operations', N'Team Operations', N'#32a852');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // These starter rows may have been customized after the migration was applied.
        }
    }
}
