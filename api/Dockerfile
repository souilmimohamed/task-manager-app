# Build stage for Angular app
FROM node:22-alpine AS angular-build
WORKDIR /angular-app
COPY angular-app/package*.json ./
RUN npm ci
COPY angular-app/ ./
RUN npm run build

# Build stage for .NET API
FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS dotnet-build
WORKDIR /src

# Copy API project files
COPY api/TaskManager.Api.csproj ./api/
RUN dotnet restore ./api/TaskManager.Api.csproj

# Copy everything else
COPY api/ ./api/
# Copy Angular build output
COPY --from=angular-build /angular-app/dist/angular-app/browser/ ./api/wwwroot/

# Build and publish
WORKDIR /src/api
RUN dotnet publish TaskManager.Api.csproj -c Release -o /app/publish --no-restore

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine AS final
WORKDIR /app

# Install curl for health checks
RUN apk add --no-cache curl

# Copy published app
COPY --from=dotnet-build /app/publish .

# Create non-root user
RUN adduser -D -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

# Expose port
EXPOSE 8080

# Environment variables for SQL Server connection
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

ENTRYPOINT ["dotnet", "TaskManager.Api.dll"]