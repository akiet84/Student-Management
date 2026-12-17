# Hard-Block Schedule Conflicts

We hard-block any **Session** creation, edit, **Instructor** assignment, **Class Offering** publication, or **Student** **Enrollment** that creates a **Schedule Conflict** for an **Instructor**, a **Student**, or a non-empty **Room** across all active (non-`CANCELLED`, non-`COMPLETED`) **Class Offerings**. Preventing double-booking at write time is a core goal of replacing manual spreadsheets, so soft warnings are insufficient.

## Considered Options

- **Soft warnings with admin override**: Rejected because overrides allow double-booked **Instructors**, **Students**, or **Rooms** to leak into active classes.
- **Requiring a Room on every Session**: Rejected because some training sessions do not reserve a physical room upfront; room conflict checks therefore apply only when `room` is non-empty.
