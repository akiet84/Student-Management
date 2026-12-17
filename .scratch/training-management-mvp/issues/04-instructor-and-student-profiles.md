# 04: Instructor and Student Profiles

**What to build:** Enable **Training Admins** to manage **Instructor** profiles with their **Qualified Courses** (`TR03`) and **Student** profiles with `ACTIVE`/`INACTIVE` status (`TR04`), with read-only access for **Training Managers** across both API and Vietnamese UI.

**Blocked by:** 02: Admin User Account Management, 03: Course Catalog and Completion Rules

**Status:** ready-for-agent

- [ ] **Training Admin** and **Training Manager** can view **Instructors** with their **Qualified Courses** (`GET /api/v1/instructors`) and **Students** with their status (`GET /api/v1/students`).
- [ ] **Training Admin** can create/update **Instructor** profiles and assign/update their list of **Qualified Courses** (`POST/PUT /api/v1/instructors`).
- [ ] **Training Admin** can update **Student** profiles and toggle `ACTIVE`/`INACTIVE` status (`PUT /api/v1/students/{id}`).
- [ ] **Training Manager**, **Instructor**, and **Student** are blocked from mutating **Instructor** or **Student** profiles with HTTP `403`.
- [ ] The Vietnamese UI provides Admin screens for **Instructor** management (including multi-select **Qualified Courses**) and **Student** management (search, edit, status toggle), with mutation buttons hidden for **Training Manager**.
- [ ] Integration tests verify **Qualified Course** assignment, **Student** status updates, and RBAC; frontend build passes.
