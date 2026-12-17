# Pessimistic Lock and Partial Unique Index for Enrollment

We enforce **Class Offering** capacity using a database pessimistic write lock on the **Class Offering** row during enrollment, paired with a PostgreSQL partial unique index on `(class_offering_id, student_id) WHERE status = 'ENROLLED'`. This guarantees concurrent registrations never exceed `maxCapacity` and never create duplicate active **Enrollments**, while preserving `CANCELLED` rows as history and allowing a **Student** to re-enroll before the **Enrollment Deadline**.

## Considered Options

- **Optimistic locking (`@Version`)**: Rejected because burst enrollments on popular **Class Offerings** would cause unnecessary retry failures instead of clean serialization.
- **Hard-deleting cancelled rows with a standard unique constraint**: Rejected because cancelling an **Enrollment** must preserve audit history (`cancelledAt`).
