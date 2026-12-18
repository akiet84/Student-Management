---
name: verify-student-management
description: "Verify the StudentManagement (Training Course & Enrollment Management) web app (React/Vite on :5173) and Spring Boot API (:8080 + PostgreSQL 16). Use when proving UI login, role-based navigation, admin user management (/users), access control, logout, or backend auth/RBAC behavior end-to-end."
---

# Verify StudentManagement

End-to-end verification skill for **StudentManagement**:
- **Primary surface:** Web UI (`http://localhost:5173`, React + Vite + TypeScript + Tailwind, Vietnamese UI).
- **Secondary surface:** REST API (`http://localhost:8080`, Spring Boot 3 + Flyway + PostgreSQL 16).
- **Isolation note:** `docker-compose.yml` uses fixed container names (`training-postgres`, `training-backend-dev`) and fixed ports (`5432`, `8080`, `5173`). Do **not** run two verification instances concurrently, and do **not** drive an existing instance started outside this run unless you explicitly verify it is clean.

Read [`features/README.md`](./features/README.md) before driving any feature.

---

## Launch

Start PostgreSQL, the Spring Boot backend (which automatically runs Flyway `V1__init_schema.sql` and `V2__seed_demo_accounts.sql`), and the Vite frontend dev server.

1. **Check for port/container conflicts first:**
   ```powershell
   docker ps --filter "name=training-" --format "{{.Names}}\t{{.Status}}"
   Get-NetTCPConnection -LocalPort 5173,8080,5432 -State Listen -ErrorAction SilentlyContinue
   ```
   If `5173`, `8080`, or `5432` are already occupied by another process/container you did not start, stop and report the conflict rather than double-driving a shared instance.

2. **Start database and backend (`--profile dev`):**
   ```powershell
   docker compose --profile dev up -d
   ```
   Wait until `http://localhost:8080/actuator/health` returns `{"status":"UP"}` (Flyway migrations and seed data finish before Spring Boot reports `UP`; Maven startup over Windows Docker bind-mounts typically takes 120–240s):
   ```powershell
   $deadline = (Get-Date).AddSeconds(300)
   do {
     try {
       $h = Invoke-RestMethod -Uri "http://localhost:8080/actuator/health" -TimeoutSec 3
       if ($h.status -eq "UP") { "BACKEND_UP"; break }
     } catch {}
     Start-Sleep -Seconds 3
   } while ((Get-Date) -lt $deadline)
   ```

3. **Start frontend dev server (`http://localhost:5173`):**
   Launch Vite as a daemon task via `run_command` with `IsDaemon: true` (and record the returned `TaskId` for cleanup):
   ```powershell
   npm --prefix frontend run dev -- --port 5173 --strictPort
   ```
   Wait until the log prints `ready in ...` (or `http://localhost:5173/login` returns HTTP `200`).

---

## Doctor

Run the read-only doctor script whenever anything looks off or before driving features:

```powershell
powershell -ExecutionPolicy Bypass -File ".agents\skills\verify-student-management\scripts\doctor.ps1"
```

It verifies:
1. `training-postgres` and `training-backend-dev` containers are running.
2. `http://localhost:8080/actuator/health` returns `{"status":"UP"}`.
3. `http://localhost:5173/login` returns HTTP `200`.
4. Vite proxy `/api/v1/auth/login` and `/api/v1/auth/me` succeed with seeded demo account `admin` / `Demo@1234`.

---

## Drive

- **Web UI:** Use Antigravity's built-in `browser` subagent (`invoke_subagent` with `TypeName: "browser"`, `Model: "flash"`). Prefer accessible labels, button text, input IDs/labels (`#identifier`, `#password`, `"Đăng nhập"`, `"Đăng xuất"`, `"Tạo tài khoản"`, `"Sửa"`, `"Khóa"`) and route paths (`/login`, `/dashboard`, `/users`, `/instructor/classes`, `/student/classes`) over fragile CSS selectors. Note that the browser sandbox blocks direct `localStorage` JS calls, redacts `#password` values, and may withhold screenshots taken on `/login` as a sensitive page — capture primary UI proof on authenticated screens (`/dashboard`, `/users`, `/student/classes`) and clear sessions via `Đăng xuất`.
- **API / Side effects:** Use `Invoke-RestMethod` (or `curl.exe -s` when writing UTF-8 Vietnamese JSON evidence in Windows PowerShell 5.1) against `http://localhost:5173/api/v1/...` (or `http://localhost:8080/api/v1/...`) and `docker exec training-postgres psql -U postgres -d training_management` to inspect or clean up test database state.
- **Seeded demo accounts** (from `V2__seed_demo_accounts.sql`, password `Demo@1234` for all):
  - `admin` (`TRAINING_ADMIN`, default route `/dashboard`, full name `Nguyễn Quản Trị`)
  - `manager` (`TRAINING_MANAGER`, default route `/dashboard`, full name `Phạm Quản Lý`, badge `Chỉ xem`)
  - `instructor` (`INSTRUCTOR`, default route `/instructor/classes`, full name `Trần Giảng Viên`)
  - `student` (`STUDENT`, default route `/student/classes`, full name `Lê Học Viên`)

Follow the exact per-feature recipes in [`features/`](./features/README.md).

---

## Evidence

Store all proof artifacts under `.scratch/verify-student-management/evidence/<run-id>/` (e.g., `20261218-162500/`).

**Proof standards:**
1. Exercise the real user path (browser form / buttons / navigation), not internal React state or test-only endpoints.
2. Capture both the **action** and the **resulting state** (e.g., login page screenshot/state + authenticated dashboard screenshot + `/api/v1/auth/me` response).
3. Record the feature ID, entry point used, command/HTTP outputs, and screenshot paths (copying any `browser` subagent screenshots into the evidence folder if needed, or referencing the host-verified screenshot path).
4. **Never** delete `.scratch/verify-student-management/evidence/` during cleanup.

---

## Cleanup

Tear down **only** the instances started by this verification run. Never kill by process name (`node`, `java`).

1. **Stop the Vite frontend daemon** using `manage_task` (`Action: "kill"`, `TaskId: "<vite-task-id>"`).
2. **Stop the Docker Compose dev stack** (`--profile dev down` removes containers and network; add `-v` only if you also want to wipe `postgres_data` volume):
   ```powershell
   docker compose --profile dev down
   ```
3. **Confirm evidence survived cleanup:**
   ```powershell
   Get-ChildItem ".scratch\verify-student-management\evidence"
   ```

---

## Helpers

- [`scripts/doctor.ps1`](./scripts/doctor.ps1) — Read-only health, proxy, and demo-auth check. Invoke with:
  ```powershell
  powershell -ExecutionPolicy Bypass -File ".agents\skills\verify-student-management\scripts\doctor.ps1"
  ```
