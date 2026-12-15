# Task Manager API

ASP.NET Core Web API targeting .NET 10, alongside the Angular app in `..\angular-app`.

## Configuration

The default SQL Server connection string uses LocalDB. Override `ConnectionStrings__DefaultConnection` for another SQL Server instance. Keep production credentials and signing keys out of appsettings files.

Initialize the development JWT key with .NET user secrets:

```powershell
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 48
$rng.GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
dotnet user-secrets set "Jwt:Key" $key --project api
```

The API applies pending migrations at startup and creates an active `admin` account with the Administrator profile if one does not exist. Set a strong initial password in user-secrets before starting:

```powershell
dotnet user-secrets set "SeedAdmin:Password" "your-strong-password-of-at-least-16-characters" --project api
```

The development password is stored in this machine's user-secrets store, not in the repository. To reset an existing seeded admin password once, set `SeedAdmin:ResetPassword` to `true` and start the API. After the API starts successfully, remove the flag so later startups do not reset the password again:

```powershell
dotnet user-secrets set "SeedAdmin:ResetPassword" "true" --project api
# Start the API, wait for startup to complete, then stop it and run:
dotnet run --project api
dotnet user-secrets remove "SeedAdmin:ResetPassword" --project api
```

In deployed environments, provide `Jwt__Key`, `Jwt__Issuer`, `Jwt__Audience`, and `ConnectionStrings__DefaultConnection` through the deployment's secret/configuration provider. The signing key must be at least 32 bytes.

## Database model

The initial migration is included. It creates users, access profiles and permissions, projects, labels, tasks and subtasks, comments, activity entries, and user notifications.

Startup applies the included migrations automatically. To apply them manually:

```powershell
Set-Location api
dotnet tool restore
dotnet ef database update
```

For later model changes, create a named migration before updating the database:

```powershell
dotnet ef migrations add DescribeYourChange
dotnet ef database update
```

## Run

```powershell
dotnet restore api
dotnet run --project api
```

When running in Development, Swagger UI is available at `/swagger`. Register with `POST /api/auth/register` using a username and password, then sign in with the username and password at `POST /api/auth/login`. Use the returned bearer token for `GET /api/auth/me`.

User management is available at `/api/users` and requires a JWT containing the `manage-users` permission. It supports listing users, retrieving one user, creating, updating, and deleting. Active users require a password; invited users may be created without one. Password hashes are never returned.

Access profile management is available at `/api/access-profiles` and uses the same permission. It supports listing, retrieving, creating, updating, and deleting profiles. The built-in Administrator profile cannot be deleted and must retain `manage-users`; deleting another profile clears that assignment from its users.

Labels and projects are managed through `/api/labels` and `/api/projects`. Authenticated users with `view-tasks` can list or retrieve them; create, update, and delete operations require `manage-settings`. Deleting a label removes its task associations, while deleting a project clears its assignment from tasks.

Registration is intentionally open for this starter. Add abuse protection and an appropriate account approval policy before exposing it publicly.
