# StudentManagement verification map

This directory is the maintained source for verifying the user-facing behavior of StudentManagement. Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Start PostgreSQL and Spring Boot backend via `docker compose --profile dev up -d` and wait for `http://localhost:8080/actuator/health` to return `UP`.
- Start Vite frontend on `http://localhost:5173` as an Antigravity daemon (`IsDaemon: true`) and record its `TaskId`.
- Seeded demo accounts from `V2__seed_demo_accounts.sql` are present (`admin`, `manager`, `instructor`, `student` with password `Demo@1234`).
- Run `powershell -ExecutionPolicy Bypass -File ".agents\skills\verify-student-management\scripts\doctor.ps1"` and require `DOCTOR_OK`.
- Never drive an instance that was not started by this verification run.

## Driving conventions

- Start every recipe from an unauthenticated `/login` state unless its preconditions say otherwise (if an existing browser session is active, click `Đăng xuất` rather than relying on JS `localStorage.clear()`, which the browser sandbox may block).
- Prefer accessible labels, button text, and input IDs (`#identifier`, `#password`, `"Đăng nhập"`, `"Đăng xuất"`) over fragile CSS selectors.
- Run browser actions through Antigravity's `browser` subagent (`TypeName: "browser"`, `Model: "flash"`).
- Run API/DB checks through PowerShell `Invoke-RestMethod` / `docker exec training-postgres psql`. When saving Vietnamese JSON responses to disk in Windows PowerShell 5.1, read raw UTF-8 bytes (`curl.exe -s` or `StreamReader` with `UTF8Encoding`) because `Invoke-WebRequest.Content` decodes headerless `application/json` as Latin-1.
- Do not remove `.scratch/verify-student-management/evidence/` during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes a browser screenshot (host-verified via `BROWSER_HOST_FACTS`) and observed URL/text state.
- API/CLI proof includes the command/endpoint, HTTP status or exit code, and response body.
- Record the feature ID and entry point used with every artifact.
- Report an unreachable path with the attempted action and the unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order:

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with browser and API` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact action/command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

## Features

- [Login](./login.md) covers demo quick-fill, manual username/email login, field validation, invalid credentials, password toggle, and `/api/v1/auth/me` verification.
- [Role-based navigation](./role-navigation.md) covers role-specific home redirects, sidebar links, `Chỉ xem` badge for `TRAINING_MANAGER`, and mobile drawer navigation.
- [Admin user management](./admin-user-management.md) covers `/users` account listing, filtering/search, creating accounts with `Instructor`/`Student` profile auto-provisioning, editing immutable-role accounts, and locking/unlocking with DB sync.
- [Access control & error routes](./access-control.md) covers unauthenticated redirects, `PublicOnlyRoute`, 403 `ForbiddenPage`, 404 `NotFoundPage`, and backend `/api/v1/users` RBAC.
- [Logout](./logout.md) covers signing out via `Đăng xuất`, clearing session state, and blocking subsequent protected route access.
