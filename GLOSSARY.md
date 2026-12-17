# Training Course & Enrollment Management

A single-context domain for managing training courses, scheduled class offerings, instructor assignments, student enrollments, attendance, assessments, class completion, and training analytics.

## Language

### Roles

**Training Admin**:
An operator who manages user accounts, **Courses**, **Instructors**, **Students**, **Class Offerings**, **Sessions**, and final class completion.
_Avoid_: Superadmin, Admin user, Staff

**Instructor**:
A domain user assigned as the sole main teacher of a **Class Offering**, responsible for recording **Attendance** and **Assessment Results** for its **Students**.
_Avoid_: Teacher, Lecturer, Trainer

**Student**:
A domain user with an `ACTIVE` or `INACTIVE` profile who browses `OPEN` **Class Offerings**, manages their **Enrollments**, and views their **Attendance** and **Assessment Results**.
_Avoid_: Learner, Trainee, Attendee

**Training Manager**:
A read-only stakeholder who monitors training KPIs, **Class Offering** capacity, **Attendance**, and completion outcomes across the organization.
_Avoid_: Viewer, Auditor, Director

### Curriculum & Scheduling

**Course**:
A reusable training catalog item with a unique code, duration, and **Completion Rule**.
_Avoid_: Subject, Program, Curriculum

**Completion Rule**:
The per-**Course** pass criteria combining a grading mode (`SCORE` on `0.0–10.0` or `PASS_FAIL`), a minimum attendance rate (default `80%`), and a minimum passing score (default `5.0` when `SCORE`).
_Avoid_: Pass policy, Grading config, Evaluation criteria

**Qualified Course**:
A **Course** listed in an **Instructor**'s teaching eligibility; only an **Instructor** qualified for a **Course** may be assigned to its **Class Offering**.
_Avoid_: Teaching skill, Allowed subject

**Class Offering**:
A scheduled run of one **Course** taught by one main **Instructor**, with a maximum capacity, an **Enrollment Deadline**, and a lifecycle (`DRAFT` → `OPEN` → `IN_PROGRESS` → `COMPLETED`, or `CANCELLED` from `DRAFT`/`OPEN`).
_Avoid_: Class, Batch, Cohort, Section

**Session**:
A single dated time slot (`startTime < endTime`) belonging to a **Class Offering**, optionally assigned a **Room** and topic.
_Avoid_: Lesson, Meeting, Slot

**Room**:
An optional physical venue string on a **Session**; when non-empty, it cannot be shared by two overlapping **Sessions** of active **Class Offerings**.
_Avoid_: Classroom, Venue, Location

**Enrollment Deadline**:
The cutoff timestamp on a **Class Offering** (defaulting to its start date at `00:00`) after which a **Student** cannot enroll in or cancel an **Enrollment**.
_Avoid_: Registration cutoff, Drop deadline

**Schedule Conflict**:
A time-range overlap on the same date between two **Sessions** belonging to active (not `CANCELLED` and not `COMPLETED`) **Class Offerings** for the same **Instructor**, **Student**, or non-empty **Room**.
_Avoid_: Time clash, Double booking, Collision

### Enrollment & Academic Records

**Enrollment**:
A **Student**'s registration in a **Class Offering** with lifecycle `ENROLLED`, `CANCELLED`, `COMPLETED_PASSED`, or `COMPLETED_FAILED`, retaining history across cancellations and re-enrollments.
_Avoid_: Registration, Booking, Seat

**Attendance**:
A binary presence record (`PRESENT` or `ABSENT`) for one **Enrollment** at one **Session**, used to compute the **Student**'s attendance rate over the total **Sessions** of the **Class Offering**.
_Avoid_: Check-in, Roll call

**Assessment Result**:
The single grading record for an **Enrollment**, holding a `0.0–10.0` score or a `PASS`/`FAIL` outcome in accordance with the **Course**'s **Completion Rule**.
_Avoid_: Grade, Mark, Score sheet
