using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using TaskManager.Api.Data;

#nullable disable

namespace TaskManager.Api.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261123135700_AddSettingsViewPermission")]
public partial class AddSettingsViewPermission : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            IF EXISTS (SELECT 1 FROM [AccessProfiles] WHERE [Id] = N'administrator')
                AND NOT EXISTS (
                    SELECT 1
                    FROM [AccessProfilePermissions]
                    WHERE [ProfileId] = N'administrator'
                      AND [PermissionId] = N'view-settings')
            BEGIN
                INSERT INTO [AccessProfilePermissions] ([ProfileId], [PermissionId])
                VALUES (N'administrator', N'view-settings');
            END
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            DELETE FROM [AccessProfilePermissions]
            WHERE [ProfileId] = N'administrator'
              AND [PermissionId] = N'view-settings';
            """);
    }
}
