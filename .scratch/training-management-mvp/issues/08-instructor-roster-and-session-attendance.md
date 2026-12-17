# 08: Instructor Roster and Session Attendance

**What to build:** Enable **Instructors** to view their assigned **Class Offerings**, inspect the `ENROLLED` **Student** roster (`TR13`), and record/update bulk per-**Session** **Attendance** (`PRESENT` or `ABSENT` with optional note) while a **Class Offering** is `IN_PROGRESS` (`TR14`), with read-only visibility for **Training Admins** and **Training Managers**.

**Blocked by:** 07: Student Enrollment, Capacity Lock, and Cancellation

**Status:** ready-for-agent

- [ ] **Instructors** can view their assigned **Class Offerings** and fetch the `ENROLLED` **Student** roster (`GET /api/v1/classes/{id}/students`); accessing another **Instructor**'s class is rejected with HTTP `403`.
- [ ] **Instructors** (for their own class), **Training Admins**, and **Training Managers** can read per-**Session** **Attendance** (`GET /api/v1/sessions/{sessionId}/attendances`).
- [ ] Only the assigned **Instructor** can save bulk **Attendance** (`PUT /api/v1/sessions/{sessionId}/attendances`) with status `PRESENT` or `ABSENT`, and writes are rejected unless the **Class Offering** is `IN_PROGRESS`.
- [ ] The Vietnamese Instructor UI provides the assigned-classes view, the **Student** roster, and a per-**Session** **Attendance** tab with bulk save and read-only lock indication when not `IN_PROGRESS`.
- [ ] Integration tests verify roster scoping per **Instructor**, bulk **Attendance** upsert uniqueness per `(session, enrollment)`, status gating (`IN_PROGRESS` only), and **Training Manager** read-only enforcement; frontend build passes.
