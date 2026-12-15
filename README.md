[README.md](https://github.com/user-attachments/files/36385540/README.md)
# Task Manager Application

A modern task management application built with Angular 21 frontend and ASP.NET Core Web API (.NET 10), featuring role-based access control, task management, and more.

![Screenshot](docs/screenshots.png?raw=true)

## Features

- **Task Management**: Create, edit, and delete tasks with subtasks
- **Role-Based Access Control**: Multiple permission levels (manage-users, manage-settings, view-tasks, etc.)
- **Project & Label Organization**: Categorize tasks by project and labels
- **User Management**: Create and manage access profiles and users
- **Authentication**: Secure JWT-based authentication
- **Real-Status Tracking**: Tasks can be status (To Do, In Progress, Review, Done)
- **Activity Tracking**: Full audit trail of task changes
- **Notifications**: User notification system for task updates

## Technology Stack

### Frontend
- **Angular 21** - Component-based framework
- **Nebular Theme** - UI component library
- **Angular Material** - Material Design components
- **Bootstrap 5** - Responsive grid system
- **Vitest** - Unit testing framework

### Backend
- **ASP.NET Core 10** - Web API framework
- **Entity Framework Core 10** - ORM
- **SQL Server** - Database (LocalDB for dev, external container for production)
- **JWT Bearer Authentication** - Secure authentication
- **Swagger** - API documentation

---

## Prerequisites

### Local Development

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10)
- [Node.js 22+](https://nodejs.org/) and npm
- [.NET SQL Server LocalDB](https://learn.microsoft.com/sql/database-engine/configure-windows/sql-server-express-localdb) (installed with .NET SDK includes this by default)

### Docker (Optional)

- **For Deployment**: Docker and Docker Compose
- **SQL Server Container**: Existing SQL Server container on your server

---

## Local Development

### 1. Clone the Repository

```bash
git clone <repository-url>
cd task-manager-app
```

### 2. API Setup

From the `api/` directory:

```bash
cd api

# Install dependencies
dotnet restore

# Generate JWT key (run once)
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 48
$rng.GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
dotnet user-secrets set "Jwt:Key" $key

# Set issuer and audience
dotnet user-secrets set "Jwt:Issuer" "TaskManager"
dotnet user-secrets set "Jwt:Audience" "TaskManager"

# Set admin password (minimum 16 characters)
dotnet user-secrets set "SeedAdmin:Password" "your-strong-password-here"

# Run the API (opens on http://localhost:5000)
dotnet run
```

### 3. Angular Setup

From the root directory (or `angular-app/` directory):

```bash
cd angular-app

# Install dependencies
npm ci

# Start the development server (opens on http://localhost:4200)
npm start
```

### 4. Access the Application

- Frontend: http://localhost:4200
- API: http://localhost:5000
- Swagger UI: http://localhost:5000/swagger
- Health Check: http://localhost:5000/health

### Admin Account

After starting the API, an admin account is automatically seeded with:
- Username: `admin`
- Password: The password you set in `SeedAdmin:Password` user secret
- Permissions: Full system access including `manage-users` and `manage-settings`

---

## Database Configuration

### Development (LocalDB)

The default `api/appsettings.json` uses SQL Server LocalDB:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.\\SQLEXPRESS;Database=AIX_DB;Trusted_Connection=True;TrustServerCertificate=True"
  }
}
```

### Production (External SQL Server)

Connect to an external SQL Server container on a Linux Docker network:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=${DB_HOST};Database=${DB_NAME};User Id=${DB_USER};Password=${DB_PASSWORD};TrustServerCertificate=True"
  }
}
```

See [Docker Deployment](#docker-deployment) for environment variable setup.

---

## API Documentation

### Authentication

#### Register a new user
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "username": "johndoe",
  "password": "Password123!",  // Minimum 8 characters
  "accessProfileId": "PROFILE_ID"  // Optional
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "johndoe",
  "password": "Password123!"
}
```

Response includes:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresAt": "2024-01-01T00:00:00Z",
  "access": {
    "id": "user-id",
    "username": "johndoe",
    "permissions": ["view-tasks", "manage-users"]
  }
}
```

#### Get current user
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Users Management

Manage users in the system. Requires `manage-users` permission.

```http
GET /api/users              # List all users
GET /api/users/{id}         # Get user by ID
POST /api/users             # Create user (requires password for active users)
PUT /api/users/{id}         # Update user
DELETE /api/users/{id}      # Delete user
```

### Access Profiles Management

Manage user roles/permissions.

```http
GET /api/access-profiles    # List all profiles
GET /api/access-profiles/{id} # Get profile by ID
POST /api/access-profiles   # Create profile
PUT /api/access-profiles/{id} # Update profile
DELETE /api/access-profiles/{id} # Delete profile (requires retain manage-users)
```

### Task Management

Manage tasks and their subtasks.

```http
GET /api/tasks                      # List all tasks
GET /api/tasks/{id}                 # Get task by ID
POST /api/tasks                     # Create task
PUT /api/tasks/{id}                 # Update task
DELETE /api/tasks/{id}              # Delete task
GET /api/tasks/assignees            # List available assignees
```

Task Status:
- `To Do`
- `In Progress`
- `Review`
- `Done`

### Labels & Projects

Manage task labels and projects.

```http
GET /api/labels        # List all labels
GET /api/labels/{id}   # Get label by ID
POST /api/labels       # Create label
PUT /api/labels/{id}   # Update label
DELETE /api/labels/{id}  # Delete label

GET /api/projects     # List all projects
GET /api/projects/{id}    # Get project by ID
POST /api/projects        # Create project
PUT /api/projects/{id}    # Update project
DELETE /api/projects/{id} # Delete project
```

### Other Endpoints

- **Comments**: `/api/tasks/{id}/comments` - Manage task comments
- **Activity**: `/api/tasks/{id}/activity` - Get task activity history
- **Notifications**: `/api/users/{id}/notifications` - Manage user notifications

---

## Docker Deployment

### Quick Start

```bash
# 1. Create Docker network
docker network create task-manager-network

# 2. Connect your SQL Server container to this network
docker network connect task-manager-network <sqlserver-container-name>

# 3. Configure environment variables
cp .env.example .env
# Edit .env with your values:
# - DB_HOST (your SQL Server container name)
# - DB_NAME (default: AIX_DB)
# - DB_USER / DB_PASSWORD (SQL Server credentials)
# - JWT_KEY (generate with: openssl rand -base64 48)
# - JWT_ISSUER (default: TaskManager.Api)
# - JWT_AUDIENCE (default: TaskManager.Client)
# - SEED_ADMIN_PASSWORD (minimum 16 characters)

# 4. Build and run
docker-compose up -d --build

# 5. Verify
curl http://localhost:8080/health
docker-compose logs -f task-manager-api
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DB_HOST` | SQL Server hostname/container name | Yes |
| `DB_NAME` | Database name | Yes |
| `DB_USER` | SQL Server username | Yes |
| `DB_PASSWORD` | SQL Server password | Yes |
| `JWT_KEY` | Base64-encoded 32+ byte signing key | Yes |
| `JWT_ISSUER` | JWT issuer | No |
| `JWT_AUDIENCE` | JWT audience | No |
| `SEED_ADMIN_PASSWORD` | Initial admin password | No |

### Access the Application

- Frontend: http://<your-server>:8080
- Health Check: http://<your-server>:8080/health

### Production Notes

- Port 8080 inside container, mapped to host
- CORS policies allow all origins (API serves SPA)
- HTTPS redirection enabled (configure reverse proxy for TLS termination)
- Use a reverse proxy (nginx, Traefik) for HTTPS
- Swagger disabled in production
- Migrations and admin seeding run automatically on startup

### Generating Secrets

```bash
# JWT key (32+ bytes, base64)
openssl rand -base64 48

# Admin password (minimum 16 characters)
openssl rand -base64 24
```

---

## Project Structure

```
task-manager-app/
├── api/                      # Backend (ASP.NET Core Web API)
│   ├── Controllers/          # REST API endpoints
│   ├── Models/               # Entity models
│   ├── Models/DTOs/          # Request/response DTOs
│   ├── Data/                 # DbContext, migrations, seeding
│   ├── Services/             # Business logic (JWT, ID generation)
│   ├── Migrations/           # EF Core migrations
│   ├── Program.cs            # Application entry point
│   └── appsettings*.json     # Configuration
│
├── angular-app/              # Frontend (Angular 21)
│   ├── src/
│   │   ├── app/
│   │   │   ├── auth/         # Authentication (service, guards, interceptors)
│   │   │   ├── home/         # Main dashboard
│   │   │   ├── login/        # Login page
│   │   │   ├── tasks/        # Tasks service
│   │   │   ├── users/        # Users service
│   │   │   ├── access-profiles/  # Access profiles service
│   │   │   ├── labels/       # Labels service
│   │   │   └── projects/     # Projects service
│   │   └── ...
│   └── package.json
│
├── docker-compose.yml        # Docker orchestration
├── .env.example              # Environment variables template
├── .gitignore
└── CLAUDE.md                 # Claude Code commands and architecture
```

---

## Database Model

### Entities

| Entity | Description | Relationships |
|--------|-------------|---------------|
| `UserAccount` | User accounts with permissions | Has one AccessProfile |
| `AccessProfile` | Role/permission profiles | Has many AccessProfilePermissions |
| `AccessProfilePermission` | Specific permissions on profiles | Links Profile and Permission |
| `TaskItem` | Task entity | Assigned to User, belongs to Project, linked to Labels |
| `TaskSubtask` | Subtasks within a Task | One-to-many with TaskItem |
| `TaskLabelLink` | Many-to-many link between Tasks and Labels | Links TaskItem and TaskLabel |
| `TaskLabel` | Task categorization labels | Linked to Tasks via TaskLabelLink |
| `TaskComment` | Comments on tasks | One-to-many with TaskItem |
| `TaskActivity` | Activity history on tasks | One-to-many with TaskItem |
| `TaskNotification` | User notifications | One-to-many with TaskItem |

### Permissions

- `manage-users` - User/AccessProfile CRUD
- `manage-settings` - Labels/Projects CRUD
- `create-tasks` - Create new tasks
- `edit-tasks` - Modify existing tasks
- `delete-tasks` - Delete tasks
- `view-tasks` - Read task information
- `view-settings` - Read labels/projects

---

## Testing

### Angular Unit Tests

```bash
cd angular-app
npm test
```

Reports:
- **Angular**: Uses Vitest via `ng test`

### API Tests

No test project currently configured. Add xUnit or NUnit projects for API testing.

---

## Development Commands

### Build Both Projects

```bash
# From root (builds Angular + API)
dotnet build api

# From root (API builds Angular automatically)
dotnet run --project api
```

### API Specific

```bash
cd api

dotnet restore                    # Restore NuGet packages
dotnet build                       # Build API
dotnet run                         # Run in Development
dotnet ef migrations add <name>    # Create new migration
dotnet ef database update          # Apply migrations
npm ci                            # Build Angular (if needed)
```

### Angular Specific

```bash
cd angular-app

npm ci                           # Install dependencies
npm start                        # Dev server (http://localhost:4200)
npm run build                    # Production build
npm test                         # Run unit tests
```

---

## Troubleshooting

### Common Issues

#### Authentication Issues
- Ensure JWT key is properly configured in `appsettings.json` or environment variables
- Check that token expiry is not exceeded
- Verify user has required permissions for the action

#### Database Connection Issues
- For LocalDB: Ensure `.\SQLEXPRESS` server is running
- For Docker: Ensure SQL Server container is running and connected to the same network
- Check connection string in `appsettings.json` or environment variables

#### Angular Build Issues
- Clear Angular cache: `rm -rf angular-app/.angular/cache`
- Reinstall dependencies: `cd angular-app && rm -rf node_modules && npm ci`
- Regenerate type definitions: `ng update @angular/cli`

---

## Security Considerations

### Development
- Keep sensitive data out of `appsettings.json` and repository
- Use `appsettings.Development.json` with LocalDB in development
- Do not commit user secrets or passwords

### Production
- Never expose JWT keys or database credentials in code
- Use environment variables or secret management systems
- Configure HTTPS with a reverse proxy
- Use strong passwords for SQL Server and admin accounts
- Apply database migrations in controlled manner
- Monitor logs for unauthorized access attempts

---

## License

[Your License Here]

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## Contact / Support

For issues, questions, or contributions please refer to the project's issue tracker or contact the development team.
