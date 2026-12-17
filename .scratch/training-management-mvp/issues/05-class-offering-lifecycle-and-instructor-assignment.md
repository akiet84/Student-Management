# 05: Class Offering Lifecycle and Instructor Assignment

**What to build:** Enable **Training Admins** to create, edit, delete (only before `IN_PROGRESS`), and manage the lifecycle (`DRAFT` → `OPEN` → `IN_PROGRESS`, and `DRAFT`/`OPEN` → `CANCELLED`) of **Class Offerings** (`TR05`), assigning one main **Instructor** validated against **Qualified Courses** (`TR07`), with default **Enrollment Deadline** set to `startDate` at `00:00`.

**Blocked by:** 04: Instructor and Student Profiles

**Status:** ready-for-agent

- [ ] **Training Admin** can create a `DRAFT` **Class Offering** (`POST /api/v1/classes`) and edit it (`PUT /api/v1/classes/{id}`); assigning an **Instructor** who does not have the **Class Offering**'s **Course** in their **Qualified Courses** is rejected with HTTP `400`/`409`.
- [ ] If `enrollmentDeadline` is omitted on creation, it defaults to `startDate` at `00:00`.
- [ ] Lifecycle endpoints (`publish`, `start`, `cancel`) enforce valid state transitions (`DRAFT` → `OPEN`, `OPEN` → `IN_PROGRESS`, `DRAFT`/`OPEN` → `CANCELLED`) and reject invalid transitions.
- [ ] Physical deletion (`DELETE /api/v1/classes/{id}`) succeeds for eligible `DRAFT` classes and is strictly rejected for `IN_PROGRESS` or `COMPLETED` **Class Offerings**.
- [ ] The Vietnamese Admin UI provides the **Class Offering** list (with filters for status, **Course**, **Instructor**), create/edit form (filtering **Instructors** by **Qualified Courses**), and lifecycle action buttons.
- [ ] Integration tests verify qualified-instructor validation, default **Enrollment Deadline**, state transitions, and deletion protection; frontend build passes.
