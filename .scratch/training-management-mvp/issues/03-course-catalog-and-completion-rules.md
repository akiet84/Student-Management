# 03: Course Catalog and Completion Rules

**What to build:** Enable **Training Admins** to create, view, edit, and delete/deactivate **Courses** along with their **Completion Rules** (`gradingType` of `SCORE` or `PASS_FAIL`, `minAttendanceRate` defaulting to `80%`, `minPassingScore` defaulting to `5.0`) (`TR02`), while allowing all authenticated roles to browse the catalog (read-only for **Training Manager**).

**Blocked by:** 01: Auth, Demo Seed, and Application Shell

**Status:** ready-for-agent

- [ ] Authenticated users can view the **Course** catalog (`GET /api/v1/courses`), and **Training Admin** can create, update, and delete **Courses** (`POST/PUT/DELETE /api/v1/courses`).
- [ ] Unique **Course** `code` and valid **Completion Rule** fields (`SCORE` with `minPassingScore` in `0–10` or `PASS_FAIL`, `minAttendanceRate` in `0–100`) are validated with clear error messages.
- [ ] Non-admin roles (including **Training Manager**) are blocked from mutating **Courses** with HTTP `403`.
- [ ] The Vietnamese UI provides the **Course** management screen for **Training Admin** (with dynamic form fields for `SCORE` vs `PASS_FAIL`) and a read-only view without mutation controls for **Training Manager**.
- [ ] Integration tests verify **Course** CRUD, validation rules, default **Completion Rule** values, and RBAC; frontend build passes.
