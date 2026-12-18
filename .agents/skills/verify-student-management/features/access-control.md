# Access control & error routes

Access control protects private routes from unauthenticated visitors, redirects authenticated users away from `/login` via `PublicOnlyRoute`, blocks unauthorized roles with a 403 page and backend `401`/`403` RBAC, and renders a 404 page for unknown paths.

## Sub-features

- `authz-unauth-redirect` redirects unauthenticated requests from `/dashboard`, `/users`, or unknown routes to `/login` (saving `location.state.from`).
- `authz-public-only` redirects authenticated visits to `/login` back to the role's home route and falls back safely when `location.state.from` is forbidden for the signed-in role.
- `authz-forbidden` renders `403 — Bạn không có quyền truy cập trang này` when an authenticated role visits a route outside its `allowedRoles`.
- `authz-not-found` renders `404 — Không tìm thấy trang` for unknown routes while authenticated.
- `authz-api-rbac` enforces backend HTTP `401 UNAUTHORIZED` (unauthenticated), `403 FORBIDDEN` (non-`TRAINING_ADMIN` calling `/api/v1/users`), `200 OK` (`TRAINING_ADMIN`), and `404 NOT_FOUND` (unknown API path).

## How to get to it (user POV)

- Navigate directly to `http://localhost:5173/dashboard` while logged out.
- While logged in as `student`, navigate directly to `http://localhost:5173/users` or `http://localhost:5173/dashboard`.
- While logged in, navigate to an unknown path such as `http://localhost:5173/non-existent-page`.

## Driving it with browser and API

Preconditions:

- `doctor.ps1` reports `DOCTOR_OK`.

- **Unauthenticated guard & safe fallback.** While logged out, navigate to `http://localhost:5173/users`. Browser redirects to `http://localhost:5173/login`. Sign in as `student` / `Demo@1234` and confirm browser lands on `/student/classes` (safe fallback rather than `/users` 403).
- **`PublicOnlyRoute` guard.** While logged in as `student`, navigate to `http://localhost:5173/login`. Browser redirects back to `http://localhost:5173/student/classes`.
- **403 Forbidden.** While logged in as `student`, navigate to `http://localhost:5173/users`. Page renders heading `403 — Bạn không có quyền truy cập trang này` (`<h2>`) and `Quay về trang chính`. Click `Quay về trang chính` to return to `/student/classes`.
- **404 Not Found.** While logged in as `student`, navigate to `http://localhost:5173/does-not-exist`. Page renders `404 — Không tìm thấy trang` (`<h2>`) and `Quay về trang chính`. Click `Quay về trang chính` to return to `/student/classes`.
- **Backend API RBAC.** Via `http://localhost:5173/api/v1`:
  - `GET /api/v1/users` with no `Authorization` header returns HTTP `401`.
  - `GET /api/v1/users` with `manager` or `student` Bearer token returns HTTP `403` (`error: "FORBIDDEN"`).
  - `GET /api/v1/users` with `admin` Bearer token returns HTTP `200`; `GET /api/v1/does-not-exist` with `admin` Bearer token returns HTTP `404` (`error: "NOT_FOUND"`).
- **Proof.** Capture screenshots of the 403 and 404 pages, confirm `Quay về trang chính` returns to `/student/classes`, and record the API `401`/`403`/`200`/`404` results in `.scratch/verify-student-management/evidence/<run-id>/`.

## Gotchas

- `TRAINING_MANAGER` has access to `/dashboard`, `/courses`, `/instructors`, `/students`, `/classes` — use `/users` (admin-only) to test 403 for `TRAINING_MANAGER`, or `/dashboard`/`/users` for `STUDENT`/`INSTRUCTOR`.
- `<Route path="*" element={<NotFoundPage />} />` is nested inside `<RequireAuth>`, so unauthenticated visits to unknown paths redirect to `/login` rather than showing 404.
- The 403 and 404 titles render as `<h2>` (via `CardTitle`), not `<h1>`.
