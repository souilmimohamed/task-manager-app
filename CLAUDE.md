# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Task Manager** application with two main components:
- **API**: ASP.NET Core Web API targeting .NET 10 (`api/`)
- **Frontend**: Angular 21 app (`angular-app/`) using Nebular theme, Angular Material, and Bootstrap

The API builds and serves the Angular app in production via `wwwroot/`. In development, they run separately.

---

## Common Commands

### API (from `api/` directory)
```bash
# Restore dependencies
dotnet restore

# Run API (development)
dotnet run --project api

# Run with HTTPS in development (from root)
dotnet run --project api --launch-profile https

# Build
dotnet build

# Apply migrations manually
dotnet ef database update

# Create a new migration
dotnet ef migrations add MigrationName
```

### Angular (from `angular-app/` directory)
```bash
# Install dependencies
npm ci

# Start dev server (http://localhost:4200)
npm start

# Build for production
npm run build

# Run tests (Vitest)
npm test
```

### Combined (from root)
```bash
# Build both (API builds Angular automatically)
dotnet build api

# Run full stack (API serves Angular from wwwroot in production)
dotnet run --project api
```

---

## Architecture

### API Structure (`api/`)
| Folder | Purpose |
|--------|---------|
| `Controllers/` | REST endpoints: Auth, Users, AccessProfiles, Labels, Projects, Tasks |
| `Models/` | Entity classes (UserAccount, TaskItem, AccessProfile, etc.) |
| `Models/DTOs/` | Request/response DTOs |
| `Data/` | `AppDbContext`, `DatabaseSeeder`, `AppDbContextFactory` |
| `Migrations/` | EF Core migrations |
| `Services/` | `JwtTokenService`, `ResourceIdGenerator` |

### Key API Features
- **JWT Authentication** with claims-based permissions (`manage-users`, `manage-settings`, `create-tasks`, `edit-tasks`, `delete-tasks`, `view-tasks`, `view-settings`)
- **EF Core + SQL Server** (LocalDB by default)
- **Auto-migrations** at startup
- **Admin seeding** with strong password from user-secrets
- **CORS** configured for `http://localhost:4200`
- **Swagger** at `/swagger` in Development

### Angular Structure (`angular-app/src/app/`)
| Folder | Purpose |
|--------|---------|
| `auth/` | AuthService, guards, interceptors, models |
| `home/` | Main dashboard component |
| `login/` | Login page |
| `tasks/` | TasksService, task types |
| `users/` | UsersService |
| `access-profiles/` | AccessProfilesService |
| `labels/` | LabelsService |
| `projects/` | ProjectsService |

### Routing
- `/login` - Public login page
- `/home/:page` - Protected (requires auth + workspace access)
  - Redirects to `/home/board` by default
  - Pages: `board`, `list`, `access`, `settings` (permission-gated)

### API Base URL Resolution
The Angular app auto-detects the API origin:
- Dev server (`:4200`) → `http://localhost:5000/api`
- Production (served by API) → same origin `/api`

---

## Development Setup

### API User Secrets (run from `api/` directory)
```powershell
# Generate JWT key (run once)
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 48
$rng.GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
dotnet user-secrets set "Jwt:Key" $key

# Set issuer/audience (required)
dotnet user-secrets set "Jwt:Issuer" "TaskManager"
dotnet user-secrets set "Jwt:Audience" "TaskManager"

# Seed admin password (min 16 chars)
dotnet user-secrets set "SeedAdmin:Password" "your-strong-password-here"
```

### Database
- Uses SQL Server LocalDB by default (`appsettings.json`)
- Migrations apply automatically on startup
- Connection string: `ConnectionStrings__DefaultConnection`

---

## Key Implementation Details

### Permission System (API)
Permissions are claims on JWT:
- `manage-users` - User/AccessProfile CRUD
- `manage-settings` - Labels/Projects CRUD
- `create-tasks` / `edit-tasks` / `delete-tasks` - Task mutations
- `view-tasks` - Read tasks
- `view-settings` - Read labels/projects

Authorization policies defined in `Program.cs:51-70`.

### Angular Auth Flow
1. `AuthService.login()` → stores JWT + access object (id, username, permissions[]) in localStorage
2. `authInterceptor` attaches Bearer token to requests
3. `authGuard` protects `/home` routes
4. `workspaceAccessGuard` validates workspace access per page
5. `AuthService.getHomeUrl()` redirects based on permissions

### Entity Relationships (Core)
- `UserAccount` → `AccessProfile` (many-to-one)
- `AccessProfile` → `AccessProfilePermission` (one-to-many)
- `TaskItem` → `UserAccount` (assignee, many-to-one)
- `TaskItem` → `Project` (many-to-one)
- `TaskItem` ↔ `TaskLabel` (many-to-many via `TaskLabelLink`)
- `TaskItem` → `TaskSubtask` (one-to-many)
- `TaskItem` → `TaskComment` / `TaskActivity` / `TaskNotification` (one-to-many)

---

## Testing
- **API**: No test project currently configured
- **Angular**: Vitest via `ng test` (see `package.json`)

---

## Build Notes
- API `.csproj` includes `BuildAngularApp` target that runs `npm ci && npm run build` before building
- Angular output goes to `angular-app/dist/angular-app/browser/` → copied to API `wwwroot/`
- Production: API serves Angular from `wwwroot/` with SPA fallback

---

## Common Tasks

### Adding a New API Endpoint
1. Create controller in `Controllers/`
2. Add DTOs in `Models/DTOs/` if needed
3. Register permission policy in `Program.cs` if new permission
4. Add Angular service method in corresponding service

### Adding a New Angular Page
1. Create component in `src/app/`
2. Add route in `app-routing-module.ts`
3. Add permission check in `AuthService.getHomeUrl()` if needed
4. Create service if new API calls needed

### Database Changes
1. Modify model in `Models/`
2. Run `dotnet ef migrations add DescribeChange`
3. Run `dotnet ef database update` (or let startup auto-apply)

---

## Docker Deployment

### Files Created
- `api/Dockerfile` - Multi-stage build (Angular + .NET)
- `api/appsettings.Production.json` - Production config with env var placeholders
- `docker-compose.yml` - Orchestration for API container
- `.env.example` - Environment variables template
- `api/.dockerignore` / `.dockerignore` - Build exclusions

### Architecture
- **Single container**: API serves Angular SPA from `wwwroot/` via `SpaFallbackController`
- **External SQL Server**: Connects to existing SQL Server container on same Docker network
- **Health checks**: `/health` endpoint for container orchestration

### Required Environment Variables
| Variable | Description | Required |
|----------|-------------|----------|
| `DB_HOST` | SQL Server hostname/container name | Yes |
| `DB_NAME` | Database name (default: `AIX_DB`) | Yes |
| `DB_USER` | SQL Server username (e.g., `sa`) | Yes |
| `DB_PASSWORD` | SQL Server password | Yes |
| `JWT_KEY` | Base64-encoded 32+ byte signing key | Yes |
| `JWT_ISSUER` | JWT issuer (default: `TaskManager.Api`) | No |
| `JWT_AUDIENCE` | JWT audience (default: `TaskManager.Client`) | No |
| `SEED_ADMIN_PASSWORD` | Initial admin password (min 16 chars) | No |

### Quick Start on Remote Linux Server

1. **Create Docker network** (if not exists):
   ```bash
   docker network create task-manager-network
   ```

2. **Ensure SQL Server container is on the same network**:
   ```bash
   docker network connect task-manager-network <sqlserver-container-name>
   ```

3. **Copy and configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your values
   # Generate JWT_KEY: openssl rand -base64 48
   ```

4. **Build and run**:
   ```bash
   docker-compose up -d --build
   ```

5. **Verify**:
   ```bash
   docker-compose logs -f task-manager-api
   curl http://localhost:8080/health
   ```

### Production Notes
- API runs on port 8080 inside container, mapped to host port 8080
- CORS allows all origins in production (API serves SPA)
- Swagger disabled in production
- HTTPS redirection enabled in production (configure reverse proxy for TLS)
- Migrations and admin seeding run automatically on startup
- Use a reverse proxy (nginx, Traefik) for HTTPS termination in production

### Generating Secrets
```bash
# JWT Key (32+ bytes, base64)
openssl rand -base64 48

# Admin password (min 16 chars)
openssl rand -base64 24
```