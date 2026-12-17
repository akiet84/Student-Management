# Training Course & Enrollment Management System (MVP)

**Status:** ready-for-agent

## Problem Statement

Training organizations managing courses, term-based class offerings, instructors, students, seat capacity, attendance, and grades manually (via spreadsheets or ad-hoc tools) frequently suffer from double-booked instructors, students, or rooms, over-enrolled classes exceeding room capacity, inconsistent pass/fail evaluation, accidental edits to finished classes, and a lack of real-time visibility into seat utilization and completion outcomes.

## Solution

Provide a centralized web application with role-based access (`TRAINING_ADMIN`, `INSTRUCTOR`, `STUDENT`, `TRAINING_MANAGER`) that digitizes the entire training lifecycle: catalog setup (**Course** and **Completion Rule**), **Instructor** qualification and **Student** profiles, **Class Offering** creation and **Session** scheduling with hard **Schedule Conflict** checks, concurrency-safe **Enrollment** and pre-deadline cancellation, per-**Session** **Attendance** and **Assessment Result** entry, immutable class completion with automated pass/fail evaluation, and a read-only analytics dashboard.

## User Stories

1. As a **Training Admin**, I want to log in with a username/email and password using JWT authentication, so that my administrative actions are securely authenticated and authorized.
2. As a **Training Admin**, I want demo accounts for all four roles pre-seeded on startup, so that the system can be logged into and demonstrated immediately.
3. As a **Training Admin**, I want to create, list, filter by role, search, update, and activate/deactivate user accounts (automatically provisioning the matching **Instructor** or **Student** profile when applicable), so that only authorized institutional users can access the system.
4. As a **Training Admin**, I want to create, edit, deactivate, and manage **Courses** with a unique code, name, description, duration in hours, and **Completion Rule** (`gradingType`, `minAttendanceRate` defaulting to `80%`, `minPassingScore` defaulting to `5.0`), so that every **Class Offering** inherits clear pass criteria.
5. As a **Training Admin**, I want to manage **Instructor** profiles and assign each **Instructor**'s **Qualified Courses**, so that only eligible **Instructors** can be assigned to a **Class Offering**.
6. As a **Training Admin**, I want to view, search, and update **Student** profiles and their `ACTIVE`/`INACTIVE` status, so that student records stay accurate.
7. As a **Training Admin**, I want to create a **Class Offering** in `DRAFT` status by selecting a **Course**, assigning one main **Instructor** qualified for that **Course**, setting `startDate`, `endDate`, `maxCapacity`, and `enrollmentDeadline` (defaulting to `startDate` at `00:00`), so that new term offerings are prepared cleanly before opening registration.
8. As a **Training Admin**, I want to generate recurring **Sessions** automatically by choosing days of the week, time range (`startTime`–`endTime`), start date, number of sessions, and optional **Room**, so that multi-week class schedules can be built quickly.
9. As a **Training Admin**, I want to add, edit, or delete individual **Sessions** on a non-`COMPLETED` and non-`CANCELLED` **Class Offering**, so that I can handle holidays or one-off schedule adjustments.
10. As a **Training Admin**, I want the system to hard-block any **Session** creation/edit, **Instructor** assignment, or **Class Offering** publication that causes a **Schedule Conflict** for an **Instructor** or a non-empty **Room** across active **Class Offerings**, so that double-booking is impossible.
11. As a **Training Admin**, I want to transition a **Class Offering** from `DRAFT` to `OPEN` (only when it has a qualified **Instructor**, at least one **Session**, and no **Schedule Conflicts**), from `OPEN` to `IN_PROGRESS`, and from `DRAFT`/`OPEN` to `CANCELLED`, so that class availability follows a strict lifecycle.
12. As a **Training Admin**, I want physical deletion of a **Class Offering** to be blocked once it is `IN_PROGRESS` or `COMPLETED`, so that active and historical training records are never lost.
13. As a **Student**, I want to browse all `OPEN` **Class Offerings** with their **Sessions**, remaining seats (`maxCapacity - enrolledCount`), and my current enrollment state, so that I can decide which classes to join.
14. As a **Student**, I want to enroll in an `OPEN` **Class Offering** before its **Enrollment Deadline** and receive immediate confirmation (`ENROLLED`), so that my seat is guaranteed.
15. As a **Student**, I want the system to reject my **Enrollment** with a clear conflict error if the **Class Offering** is already at `maxCapacity` (even under concurrent requests), if I am already `ENROLLED` in it, if the **Enrollment Deadline** has passed, or if any of its **Sessions** has a **Schedule Conflict** with another active **Class Offering** I am `ENROLLED` in, so that capacity and schedules are never violated.
16. As a **Student**, I want to cancel my **Enrollment** while the **Class Offering** is still `OPEN` and before its **Enrollment Deadline**, freeing the seat while preserving my cancellation history, so that I can adjust my schedule.
17. As a **Student**, I want to re-enroll in a **Class Offering** I previously cancelled if it is still `OPEN`, before its **Enrollment Deadline**, has available capacity, and has no **Schedule Conflict**, so that changing my mind before the deadline is supported.
18. As a **Student**, I want to view a "My Classes" list showing my past and current **Enrollments**, live or final attendance rate, **Assessment Result**, and pass/fail status, so that I can track my training progress.
19. As an **Instructor**, I want to view the **Class Offerings** assigned to me and the list of `ENROLLED` **Students** in each class, so that I know who I am teaching.
20. As an **Instructor**, I want to record and update bulk **Attendance** (`PRESENT` or `ABSENT`, with optional note) per **Session** while the **Class Offering** is `IN_PROGRESS`, so that student participation is tracked accurately.
21. As an **Instructor**, I want to record and update **Assessment Results** (`0.0–10.0` numeric score when `gradingType = SCORE`, or `PASS`/`FAIL` when `gradingType = PASS_FAIL`, plus optional note) alongside each **Student**'s computed attendance rate while the **Class Offering** is `IN_PROGRESS`, so that final evaluations are ready for completion.
22. As a **Training Admin**, I want to confirm completion of an `IN_PROGRESS` **Class Offering** (transitioning it to `COMPLETED`), previewing and automatically evaluating every `ENROLLED` **Student** against the **Course**'s **Completion Rule** into `COMPLETED_PASSED` or `COMPLETED_FAILED` with a persisted `finalAttendanceRate` snapshot, so that outcomes are consistent and auditable.
23. As a **Training Admin** or **Instructor**, I want all **Attendance** and **Assessment Result** edits to be permanently blocked once a **Class Offering** is `COMPLETED`, so that finalized grades and attendance cannot be tampered with.
24. As a **Training Manager** (and **Training Admin**), I want a dashboard displaying KPI totals (total **Courses**, **Class Offerings** by status, total `ENROLLED` count, average seat fill rate, overall completion/pass rate) plus breakdowns by **Class Offering**, **Course**, and **Instructor**, so that I can monitor training effectiveness.
25. As a **Training Manager**, I want read-only access to browse **Courses**, **Instructors**, **Students**, **Class Offerings**, **Attendance**, and **Assessment Results** with all mutating actions blocked at the API and hidden in the UI, so that I can audit details without risking accidental changes.

## Implementation Decisions

- **Architecture & Localization**: Monorepo with Spring Boot 3 (Java 17/21, Spring Web, Spring Security + JWT, Spring Data JPA, Bean Validation, Flyway), React + Vite + TypeScript + Tailwind CSS + shadcn/ui + Recharts, and PostgreSQL 16 via Docker Compose (see ADR-0001). Code, APIs, and database schema use English; the UI is in Vietnamese.
- **Backend Modularization**: Organize backend logic by domain module: `auth` (`TR01`), `course` (`TR02`), `instructor` (`TR03`), `student` (`TR04`), `offering` (`TR05–TR08`), `enrollment` (`TR09–TR12`), `academic` (`TR13–TR16`), and `dashboard` (`TR18`), supported by shared `config` (Security/JWT/CORS/OpenAPI) and `common` (uniform JSON error responses `{ timestamp, status, error, message, details }`).
- **RBAC Matrix**:
  - `TRAINING_ADMIN`: Full CRUD on accounts (`TR01`, no self-register), **Courses**, **Instructors**, **Students**, **Class Offerings**, **Sessions**, lifecycle transitions including completion (`TR16`), and dashboard read access (`TR18`).
  - `INSTRUCTOR`: Read assigned **Class Offerings** and their **Students** (`TR13`), write **Attendance** (`TR14`) and **Assessment Results** (`TR15`) only for their own `IN_PROGRESS` classes.
  - `STUDENT`: Read `OPEN` **Class Offerings** (`TR09`), enroll (`TR10–TR11`), cancel own **Enrollment** before deadline (`TR12`), read own **Enrollments**, **Attendance**, and **Assessment Results**.
  - `TRAINING_MANAGER`: Strictly read-only across dashboard (`TR18`) and all operational lists/details.
- **Domain Data Model & Database Constraints** (managed via Flyway):
  - Core entities: `users`, `courses`, `instructors`, `instructor_courses`, `students`, `class_offerings`, `sessions`, `enrollments`, `attendances`, `assessment_results`.
  - `users` has 1-to-0..1 profile links to `instructors` and `students`.
  - `courses` stores `code` (unique), `name`, `description`, `duration_hours`, `grading_type` (`SCORE` | `PASS_FAIL`), `min_attendance_rate` (default `80.0`), `min_passing_score` (default `5.0`), `active`.
  - `sessions` enforces `CHECK (end_time > start_time)`.
  - `enrollments` enforces a PostgreSQL partial unique index on `(class_offering_id, student_id) WHERE status = 'ENROLLED'` so cancelled rows remain as history while re-enrollment is allowed (see ADR-0002).
  - `attendances` enforces `UNIQUE (session_id, enrollment_id)`.
  - `assessment_results` enforces `UNIQUE (enrollment_id)`.
- **State Machines**:
  - **Class Offering**: `DRAFT` → `OPEN` (requires qualified **Instructor**, >= 1 **Session**, zero **Schedule Conflicts**) → `IN_PROGRESS` → `COMPLETED` (locks edits, evaluates enrollments); `DRAFT` | `OPEN` → `CANCELLED`. Physical deletion is permitted only before `IN_PROGRESS` (e.g., `DRAFT` with no enrollments) and forbidden for `IN_PROGRESS` / `COMPLETED` (see ADR-0005).
  - **Enrollment**: created as `ENROLLED`; `ENROLLED` → `CANCELLED` (when **Class Offering** is `OPEN` and `now <= enrollmentDeadline`); `ENROLLED` → `COMPLETED_PASSED` | `COMPLETED_FAILED` (on **Class Offering** completion).
- **Schedule Conflict Rule** (see ADR-0004): Two **Sessions** overlap when `sessionA.sessionDate == sessionB.sessionDate` and `sessionA.startTime < sessionB.endTime && sessionB.startTime < sessionA.endTime`. Conflicts are hard-blocked across all **Class Offerings** whose status is neither `CANCELLED` nor `COMPLETED`, checked for **Instructor**, non-empty **Room**, and (at enrollment) **Student**'s other `ENROLLED` active classes.
- **Concurrency-Safe Enrollment** (see ADR-0002 & ADR-0003): Enrolling acquires a pessimistic write lock on the target **Class Offering** row inside a database transaction, validates `OPEN` status, `now <= enrollmentDeadline`, no existing `ENROLLED` row, `enrolledCount < maxCapacity` (returning HTTP `409 Conflict` when full), and zero **Schedule Conflicts**, then inserts the `ENROLLED` row.
- **Attendance Rate & Completion Evaluation** (see ADR-0005):
  - `attendanceRate = (count(PRESENT) / totalSessionsOfClass) * 100`.
  - On `POST /api/v1/classes/{id}/complete`, for each `ENROLLED` record:
    - `SCORE`: passes iff `attendanceRate >= course.minAttendanceRate` AND `score != null && score >= course.minPassingScore`.
    - `PASS_FAIL`: passes iff `attendanceRate >= course.minAttendanceRate` AND `passed == true`.
  - Updates status to `COMPLETED_PASSED` or `COMPLETED_FAILED`, persists `final_attendance_rate` and `completed_at`.
- **REST API Surface** (all under `/api/v1` with Bearer JWT):
  - Auth & Users (`TR01`): `POST /auth/login`, `GET /auth/me`, `GET/POST /users`, `PUT /users/{id}`.
  - Catalog (`TR02–TR04`): `GET/POST /courses`, `PUT/DELETE /courses/{id}`, `GET/POST /instructors`, `PUT /instructors/{id}`, `GET /students`, `PUT /students/{id}`.
  - Offerings & Sessions (`TR05–TR08`): `GET/POST /classes`, `GET/PUT/DELETE /classes/{id}`, `POST /classes/{id}/sessions/generate`, `POST /classes/{id}/sessions`, `PUT/DELETE /classes/{id}/sessions/{sessionId}`, `POST /classes/{id}/{publish|start|cancel|complete}`.
  - Enrollments (`TR09–TR12`): `POST /classes/{id}/enroll`, `POST /enrollments/{id}/cancel`, `GET /enrollments/my`.
  - Academic (`TR13–TR15`): `GET /classes/{id}/students`, `GET/PUT /sessions/{sessionId}/attendances`, `GET/PUT /classes/{id}/assessments`.
  - Dashboard (`TR18`): `GET /dashboard/summary`.

## Testing Decisions

- **What makes a good test**: Tests must verify external behavior through public seams (HTTP API contracts, status codes, persisted database state, and role-based access rules) rather than asserting on private methods, internal helper calls, or mock interactions.
- **Primary testing seam**: Spring Boot full-stack HTTP integration tests (`MockMvc` / `TestRestTemplate`) backed by a real PostgreSQL instance (e.g., Testcontainers or local test PostgreSQL with Flyway migrations applied), because critical invariants (partial unique index `uq_active_enrollment`, pessimistic write locks under concurrency, `CHECK` constraints, and Spring Security RBAC) only behave faithfully against real PostgreSQL and the full security filter chain.
- **Modules & critical behaviors to test**:
  - **Auth & RBAC**: JWT login, role enforcement across all 4 roles, read-only enforcement for `TRAINING_MANAGER`, no self-register endpoint.
  - **Schedule Conflict Service / Offerings**: Recurring session generation, single-session edits, hard-blocking **Instructor**, **Room** (non-empty only), and **Student** conflicts while ignoring `CANCELLED` and `COMPLETED` classes; blocking physical deletion of `IN_PROGRESS`/`COMPLETED` classes.
  - **Enrollment Concurrency & Lifecycle**: Concurrent enrollment bursts never exceed `maxCapacity`, duplicate active enrollment blocked, cancellation before vs after `enrollmentDeadline`, and valid re-enrollment after cancellation preserving history.
  - **Academic Completion & Immutability**: Both `SCORE` and `PASS_FAIL` completion rules, `finalAttendanceRate` snapshot persistence, and rejection of **Attendance** / **Assessment Result** edits once `COMPLETED`.
  - **Dashboard Aggregation**: Accurate KPI counts, fill rates, and pass rates across statuses, **Courses**, and **Instructors**.
  - **Frontend build verification**: Clean TypeScript compilation and Vite production build on every vertical slice.
- **Prior art**: Greenfield repository (no existing test suite yet); the first vertical slice establishes the shared PostgreSQL integration test harness reused by all subsequent tickets.

## Out of Scope

- `TR17` — Personal calendar view.
- LMS e-learning content, SCORM packages, or online/live virtual classrooms.
- Tuition fees, invoicing, or payment processing.
- Digital signatures or verifiable digital certificates.
- Automated schedule optimization algorithms.
- Student self-registration (see ADR-0003).
- Enrollment waitlists when a **Class Offering** is full (see ADR-0003).

## Further Notes

- **End-to-End Demo Flow**:
  1. **Training Admin** logs in → creates/verifies a **Course** (`minAttendanceRate = 80%`, `minPassingScore = 5.0`) → creates a **Class Offering** → generates recurring **Sessions** → assigns a qualified **Instructor** (demonstrating **Schedule Conflict** blocking) → publishes to `OPEN`.
  2. **Student** logs in → browses `OPEN` **Class Offerings** → enrolls (demonstrating conflict blocking, full-capacity blocking, pre-deadline cancellation, and re-enrollment).
  3. **Training Admin** starts the **Class Offering** (`IN_PROGRESS`).
  4. **Instructor** logs in → views class roster → records **Attendance** per **Session** → records **Assessment Results**.
  5. **Training Admin** confirms completion (`COMPLETED`) → verifies automatic `COMPLETED_PASSED` / `COMPLETED_FAILED` evaluation and locked edits.
  6. **Student** views final results; **Training Manager** views updated KPIs on the Dashboard in read-only mode.
