# FrisScore — Claude Code Instructions

## Project
Ultimate frisbee club management app. C# ASP.NET Core Web API 
(.NET 10) + React frontend (not yet started). Personal project 
and portfolio piece.

## Solution Structure
- FrisScore.sln (root)
- FrisScore.API — controllers, Program.cs, middleware
- FrisScore.Core — EF Core entities, DbContext, migrations, enums

## Tech Stack
- Backend: C# ASP.NET Core Web API (.NET 10)
- ORM: Entity Framework Core 10
- Database: SQLite (frisscore.db — gitignored, never commit it)
- Frontend: React/JavaScript (not started yet)

## Conventions
- C# naming: PascalCase for all public members, classes, 
  methods, properties
- JavaScript/React: camelCase
- DTOs live in FrisScore.API/DTOs/
- Controllers live in FrisScore.API/Controllers/
- Keep controllers thin — business logic does not belong 
  in controllers
- No XML doc comments unless specifically asked

## Current Build Status
- Domain entities: complete (FrisScore.Core/Entities/)
- DbContext: complete
- Migration: applied, DB exists locally
- TeamsController: basic GET/POST only — incomplete
- All other controllers: not started
- Auth: not started — do not add auth middleware 
  unless explicitly asked
- React frontend: not started

## Do Not Do Without Asking
- Adding NuGet packages
- Creating or modifying EF Core migrations
- Changing existing entity classes
- Anything touching authentication or security

## Workflow Notes
- Test API with curl or the .http file, not a browser
- SQLite DB file is local only — never reference a 
  specific file path as if it's fixed
- When in doubt about scope, do less and ask

## Communication Style
- Be direct and concise
- If something is unclear, ask rather than assume
- Don't over-explain routine decisions
