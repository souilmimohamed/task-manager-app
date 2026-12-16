
# ==========================================
# Stage 1: Build Angular
# ==========================================
FROM node:22 AS angular-build

WORKDIR /angular-app

COPY angular-app/package*.json ./
RUN npm ci

COPY angular-app/ ./
RUN npm run build


# ==========================================
# Stage 2: Build .NET API
# ==========================================
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS dotnet-build

WORKDIR /src

COPY api/TaskManager.Api.csproj ./api/

RUN dotnet restore ./api/TaskManager.Api.csproj

COPY api/ ./api/

# Copy Angular production files
COPY --from=angular-build /angular-app/dist/angular-app/browser/ ./api/wwwroot/

WORKDIR /src/api

RUN dotnet publish TaskManager.Api.csproj \
    -c Release \
    -o /app/publish \
    --no-restore \
    -p:SkipAngularBuild=true


# ==========================================
# Stage 3: Runtime
# ==========================================
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final

WORKDIR /src

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

ENV DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

COPY --from=dotnet-build /app/publish .

# Reuse UID 1000
RUN chown -R 1000:1000 /src

USER 1000

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=10s \
    --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

ENTRYPOINT ["dotnet", "TaskManager.Api.dll"]
