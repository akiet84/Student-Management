# 02: Admin User Account Management

**What to build:** Allow a **Training Admin** to list, filter by role, search, create, update, and activate/deactivate user accounts across all four roles (`TR01`), automatically creating the linked **Instructor** or **Student** profile when provisioning those roles, with full Vietnamese Admin UI and RBAC enforcement.

**Blocked by:** 01: Auth, Demo Seed, and Application Shell

**Status:** ready-for-agent

- [ ] **Training Admin** can list users with role filtering and search (`GET /api/v1/users`), create a new account (`POST /api/v1/users`), and update user details or toggle `active` status (`PUT /api/v1/users/{id}`).
- [ ] Creating an account with role `INSTRUCTOR` or `STUDENT` automatically provisions the corresponding **Instructor** or **Student** profile record.
- [ ] Deactivated users are blocked from logging in and calling protected endpoints.
- [ ] Non-admin roles (**Instructor**, **Student**, **Training Manager**) receive HTTP `403` when attempting to create or modify user accounts.
- [ ] The Vietnamese Admin UI displays the account table with role filters, create/edit forms, and lock/unlock controls.
- [ ] Integration tests cover account creation with profile auto-provisioning, deactivation blocking login, and RBAC enforcement; frontend build passes.
