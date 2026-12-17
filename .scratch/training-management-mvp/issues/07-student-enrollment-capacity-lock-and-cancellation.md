# 07: Student Enrollment, Capacity Lock, and Cancellation

**What to build:** Enable **Students** to browse `OPEN` **Class Offerings** with remaining seat counts and schedules (`TR09`), enroll with concurrency-safe capacity locking and **Student** **Schedule Conflict** checks (`TR10`, `TR11`, `TR08`), cancel an **Enrollment** before the **Enrollment Deadline** while preserving history (`TR12`), re-enroll if still eligible, and track their **Enrollments** in "My Classes".

**Blocked by:** 06: Session Scheduling and Schedule Conflict Blocking

**Status:** ready-for-agent

- [ ] **Students** can browse `OPEN` **Class Offerings** (`GET /api/v1/classes`) showing `enrolledCount`, `maxCapacity`, remaining seats, **Sessions**, and their own enrollment status, and view their own **Enrollments** (`GET /api/v1/enrollments/my`).
- [ ] Enrolling (`POST /api/v1/classes/{id}/enroll`) acquires a pessimistic write lock on the **Class Offering** and verifies in order: **Class Offering** is `OPEN`, `now <= enrollmentDeadline`, **Student** is not already `ENROLLED` in this class, `enrolledCount < maxCapacity` (returning HTTP `409 Conflict` when full), and no **Schedule Conflict** with any **Session** of the **Student**'s other `ENROLLED` active **Class Offerings**.
- [ ] Cancelling (`POST /api/v1/enrollments/{id}/cancel`) succeeds only when the **Class Offering** is `OPEN` and `now <= enrollmentDeadline`, transitions the **Enrollment** to `CANCELLED` with `cancelledAt` (preserving the row), and frees the seat.
- [ ] A **Student** who cancelled an **Enrollment** can re-enroll in the same **Class Offering** while it remains `OPEN`, before the **Enrollment Deadline**, with available capacity and no **Schedule Conflict**, without losing the prior `CANCELLED` history row.
- [ ] The Vietnamese Student UI provides the Open Classes browser (showing schedule, remaining seats, enroll action, and clear full/conflict error alerts) and the "Lớp học của tôi" screen with pre-deadline cancel confirmation.
- [ ] Integration tests verify concurrent enrollment bursts never exceed `maxCapacity`, duplicate enrollment rejection, **Student** **Schedule Conflict** blocking, pre/post-deadline cancellation, and valid re-enrollment; frontend build passes.
