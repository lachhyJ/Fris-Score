# Working in FrisScore

## Project
Ultimate frisbee club management app — calendar, attendance, teams, tournaments, games.
Personal project and portfolio piece. C# ASP.NET Core Web API (.NET 10) backend with a
React + Vite frontend (`frisscore-ui/`). GitHub: github.com/lachhyJ/FrisScore (backend is
tracked; `frisscore-ui/` is currently untracked — see Project-specific overrides).

## Structure
- `FrisScore.slnx` — solution root (note: `.slnx`, not `.sln`).
- `FrisScore.API` — controllers (`Controllers/`), `Program.cs`, DTOs (`DTOs/`), services
  (`Services/`), auth extensions (`Extensions/`). SQLite db at `FrisScore.API/frisscore.db`.
- `FrisScore.Core` — EF Core entities (`Entities/`), `FrisScoreDbContext`
  (`Data/FirstScoreDbContext.cs` — the filename still carries an old typo; the class is
  `FrisScoreDbContext`), migrations (`Migrations/`), enums.
- `frisscore-ui` — Vite + React 19 SPA. React Router 7, Tailwind CSS 4, shadcn/ui,
  `@base-ui/react`, lucide-react. `src/{api,components,contexts,lib,pages}`.

## Tech stack
- Backend: C# ASP.NET Core Web API (.NET 10), EF Core 10, SQLite (`frisscore.db`).
- Auth: ASP.NET Core Identity (`User` + `IdentityRole<int>`) + JWT bearer. Role-based —
  `[Authorize]` on controllers, `TeamAuthorizationService` for team-scoped checks,
  `JwtService` issues tokens.
- API docs: OpenAPI via `AddOpenApi` / `MapOpenApi` (Development only).
- Frontend: React 19 + Vite, React Router 7, Tailwind CSS 4, shadcn/ui.

## Conventions
- C# naming: PascalCase for all public members, classes, methods, properties.
- JavaScript/React: camelCase.
- DTOs live in `FrisScore.API/DTOs/`; controllers in `FrisScore.API/Controllers/`.
- Keep controllers thin — business logic goes in `Services/`, not controllers.
- No XML doc comments unless specifically asked.

## Build status
- Backend: entities, DbContext, and 2 migrations (`InitialCreate` + `AddIdentity`) applied;
  CRUD controllers + DTOs for all Phase 1 entities; Identity + JWT + role-based auth; a CORS
  policy for the UI. DB exists locally.
- Frontend: scaffolded and underway — auth flow (`AuthContext`, `ProtectedRoute`,
  `Layout`), routes for `/login`, `/calendar`, `/attendance`, and `/attendance/overview`
  (Coach-only). Last substantive work mid-2026.
- `~/moxie-vault/30-projects/frisscore/overview.md` carries the live checklist.

## Deployment
Local only — no deploy pipeline. Backend runs from `FrisScore.API` (see
`Properties/launchSettings.json`); frontend via `npm run dev` in `frisscore-ui/`.
`frisscore.db` is local-only, never committed — don't assume a fixed path for it.

## Do not do without asking
- Adding NuGet or npm packages.
- Creating or modifying EF Core migrations.
- Changing existing entity classes.
- Anything touching the existing authentication / JWT / Identity setup or the authorization rules.
- When in doubt about scope, do less and ask.

## Workflow notes
- Test the API with curl or `FrisScore.API/FrisScore.API.http`, not a browser.
- Run the frontend against a local backend: `frisscore-ui/.env` sets the API base URL, and
  the backend's `Cors:AllowedOrigin` config must match the UI's dev origin.

## Project docs
Durable history / context lives in `~/moxie-vault/30-projects/frisscore/` (source of truth
`/mnt/tank/vault/30-projects/frisscore/` on the NAS — both safe to write to directly),
split into the standard four files (see `~/.claude/rules/project-workflow.md` for what goes
where):
- `overview.md` — current state, the Phase 1 / Phase 2 roadmap, stack, build-status checklist
- `session-log.md` — dated narrative, newest entry first
- `backlog.md` — Phase 1 task checklist and deferred items
- `decisions.md` — dated architecture / design decisions, newest appended

`session-template.md` is the end-of-session update ritual. When told "update the docs" with
no other target named, default here and follow it. Ask before writing.

## Project-specific overrides
- `frisscore-ui/` is untracked in git as of Aug 2026 — confirm with Lachlan whether it
  should be committed to this repo or split out, before putting frontend work under version
  control.
