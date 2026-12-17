# 09: Assessment Results and Class Completion

**What to build:** Enable **Instructors** to enter **Assessment Results** (`0.0–10.0` score for `SCORE` or `PASS`/`FAIL` for `PASS_FAIL`, alongside live attendance rate) (`TR15`), enable **Training Admins** to confirm completion of an `IN_PROGRESS` **Class Offering** (`TR16`)—automatically evaluating every `ENROLLED` **Student** against the **Course**'s **Completion Rule**, persisting `COMPLETED_PASSED`/`COMPLETED_FAILED` and `finalAttendanceRate` snapshot, and permanently locking **Attendance** and **Assessment Result** edits—and display final results to **Students**.

**Blocked by:** 08: Instructor Roster and Session Attendance

**Status:** ready-for-agent

- [ ] **Instructors** (for their own `IN_PROGRESS` class) can read and save **Assessment Results** (`GET/PUT /api/v1/classes/{id}/assessments`) matching the **Course**'s **Completion Rule** (`SCORE` in `0.0–10.0` or `PASS_FAIL`), with each **Student**'s live attendance rate (`PRESENT / totalSessions * 100`) returned.
- [ ] **Training Admin** can confirm completion (`POST /api/v1/classes/{id}/complete`) on an `IN_PROGRESS` **Class Offering**, transitioning it to `COMPLETED`, evaluating every `ENROLLED` **Student** (`attendanceRate >= minAttendanceRate` AND either `score >= minPassingScore` for `SCORE` or `passed == true` for `PASS_FAIL`), updating each **Enrollment** to `COMPLETED_PASSED` or `COMPLETED_FAILED`, and saving `finalAttendanceRate` and `completedAt`.
- [ ] Once a **Class Offering** is `COMPLETED`, any attempt to modify its **Attendance** or **Assessment Results** is rejected with HTTP `409`/`400`.
- [ ] The Vietnamese UI provides: (1) Instructor grading tab adapting dynamically to `SCORE` vs `PASS_FAIL` and showing locked state when `COMPLETED`; (2) Admin completion confirmation modal previewing projected pass/fail outcomes before confirming; (3) updated Student "Lớp học của tôi" view displaying attendance rate, score/result, and `Đạt`/`Không đạt` status.
- [ ] Integration tests verify both `SCORE` and `PASS_FAIL` completion evaluations, `finalAttendanceRate` snapshot persistence, post-completion edit locking, and RBAC; frontend build passes.
