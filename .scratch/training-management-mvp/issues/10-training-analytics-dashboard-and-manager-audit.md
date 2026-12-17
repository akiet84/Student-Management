# 10: Training Analytics Dashboard and Manager Audit

**What to build:** Deliver the analytics dashboard (`TR18`) for **Training Managers** (strictly read-only) and **Training Admins** showing KPI totals, **Class Offering** distribution by status, seat fill rates, and completion/pass rates by **Course** and **Instructor**, and verify the full read-only audit experience for **Training Managers** plus the end-to-end demo scenario across all four roles.

**Blocked by:** 09: Assessment Results and Class Completion

**Status:** ready-for-agent

- [ ] `GET /api/v1/dashboard/summary` is accessible to `TRAINING_MANAGER` and `TRAINING_ADMIN` (and rejected with HTTP `403` for `INSTRUCTOR` and `STUDENT`), returning total **Courses**, **Class Offering** counts per status (`DRAFT`, `OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`), total `ENROLLED` count, average seat fill rate, overall completion/pass rate, fill rate per **Class Offering**, and pass/fail rates grouped by **Course** and by **Instructor**.
- [ ] The Vietnamese Dashboard UI renders KPI cards, Recharts visualizations (classes by status, seat fill rate, pass/fail rate by **Course** and **Instructor**), and detail tables.
- [ ] **Training Manager** has strictly read-only navigation across the Dashboard, **Courses**, **Instructors**, **Students**, **Class Offerings**, **Attendance**, and **Assessment Results**, with all create/edit/delete/confirm controls hidden in the UI and rejected by the API.
- [ ] Integration tests verify dashboard metric calculations across multiple statuses and **Courses** plus read-only RBAC across endpoints; backend tests, frontend production build, and the end-to-end demo flow (**Training Admin** → **Student** → **Instructor** → **Training Admin** → **Training Manager**) all pass cleanly.
