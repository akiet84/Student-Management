# 01: Auth, Demo Seed, and Application Shell

**What to build:** Bootstrap the monorepo (PostgreSQL 16 via Docker Compose, Spring Boot 3 backend with Flyway schema and 4-role demo seed data, React/Vite/TypeScript/Tailwind/shadcn/ui Vietnamese frontend shell) and deliver end-to-end JWT login (`TR01`), current-user profile retrieval, role-guarded navigation for all four roles (**Training Admin**, **Instructor**, **Student**, **Training Manager**), uniform JSON error handling, and the shared PostgreSQL integration test harness.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Starting local PostgreSQL via Docker Compose and running the backend applies the full Flyway schema migration (all 10 domain tables, foreign keys, `end_time > start_time` check constraint, unique constraints, and partial unique index for active **Enrollments**) and seeds demo accounts for all four roles.
- [ ] Users can log in via `POST /api/v1/auth/login` to receive a JWT and retrieve their identity and role via `GET /api/v1/auth/me`; invalid credentials return HTTP `401` with the standard JSON error payload.
- [ ] No self-registration endpoint exists.
- [ ] The Vietnamese frontend provides a Login screen, persists JWT auth state, enforces role-based route guards, and renders the authenticated app layout (Sidebar + Topbar) tailored to the logged-in role.
- [ ] Integration tests verify login, `/auth/me`, unauthorized access rejection, and role guards against PostgreSQL, and both backend tests and frontend production build pass cleanly.
