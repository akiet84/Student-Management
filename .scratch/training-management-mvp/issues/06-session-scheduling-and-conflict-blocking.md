# 06: Session Scheduling and Schedule Conflict Blocking

**What to build:** Enable **Training Admins** to generate recurring **Sessions** automatically (days of week, time range, start date, session count, optional **Room**) and add/edit/delete individual **Sessions** on non-`COMPLETED`/non-`CANCELLED` **Class Offerings** (`TR06`), while hard-blocking **Schedule Conflicts** (`TR08`) for **Instructors** and non-empty **Rooms** across all active **Class Offerings** during session mutations, instructor reassignments, and class publication.

**Blocked by:** 05: Class Offering Lifecycle and Instructor Assignment

**Status:** ready-for-agent

- [ ] **Training Admin** can generate recurring **Sessions** (`POST /api/v1/classes/{id}/sessions/generate`) and add, edit, or delete individual **Sessions** (`POST/PUT/DELETE /api/v1/classes/{id}/sessions`) while the **Class Offering** is not `COMPLETED` or `CANCELLED`.
- [ ] Any **Session** with `endTime <= startTime` is rejected with a validation error.
- [ ] Hard-blocking **Schedule Conflict** checks prevent overlapping time ranges on the same date across active (non-`CANCELLED`, non-`COMPLETED`) **Class Offerings** for the same **Instructor** or the same non-empty **Room**; empty/null **Rooms** do not conflict with each other, and `CANCELLED`/`COMPLETED` classes are ignored.
- [ ] Publishing a **Class Offering** (`DRAFT` → `OPEN`) requires a qualified **Instructor**, at least one **Session**, and zero **Schedule Conflicts**; reassigning an **Instructor** on a **Class Offering** also enforces **Schedule Conflict** checks.
- [ ] The Vietnamese Admin Class Detail UI provides a recurring schedule generator modal, a per-**Session** edit/add/delete table, and clear Vietnamese conflict error messages when blocked.
- [ ] Integration tests cover recurring generation, single-session CRUD, **Instructor** and **Room** conflict blocking, ignoring `CANCELLED`/`COMPLETED` classes, and publish preconditions; frontend build passes.
