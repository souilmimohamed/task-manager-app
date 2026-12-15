using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TaskManager.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddUsernameToUsers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Username",
                table: "Users",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.Sql(
                """
                ;WITH LegacyUsernames AS
                (
                    SELECT
                        [Id],
                        LOWER(LEFT([Email], CHARINDEX('@', [Email] + '@') - 1)) AS [BaseUsername],
                        ROW_NUMBER() OVER
                        (
                            PARTITION BY LOWER(LEFT([Email], CHARINDEX('@', [Email] + '@') - 1))
                            ORDER BY [Id]
                        ) AS [DuplicateNumber]
                    FROM [Users]
                )
                UPDATE [Users]
                SET [Username] =
                    CASE
                        WHEN LegacyUsernames.[DuplicateNumber] = 1
                            THEN LEFT(LegacyUsernames.[BaseUsername], 64)
                        ELSE LEFT(
                            LegacyUsernames.[BaseUsername],
                            63 - LEN([Users].[Id])) + '-' + [Users].[Id]
                    END
                FROM [Users]
                INNER JOIN LegacyUsernames ON [Users].[Id] = LegacyUsernames.[Id];
                """);

            migrationBuilder.AlterColumn<string>(
                name: "Username",
                table: "Users",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(64)",
                oldMaxLength: 64,
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_Username",
                table: "Users",
                column: "Username",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Users_Username",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "Username",
                table: "Users");
        }
    }
}
