# Admin user management

Admin user management lets a `TRAINING_ADMIN` list, filter by role or status, search, create, edit, and lock/unlock accounts across all four roles on `/users`, automatically provisioning and syncing linked `Instructor` or `Student` profiles and immediately blocking deactivated accounts.

## Sub-features

- `users-list-filter` lists all user accounts on `/users` with role filter, active-status filter, debounced search (`username`/`email`/`fullName`), and `Đặt lại` reset.
- `users-create-provision` creates a user account via `Tạo tài khoản` (`POST /api/v1/users`) and atomically provisions a linked `Instructor` (`Hồ sơ GV #...`) or `Student` (`Hồ sơ HV #...`) profile when creating those roles.
- `users-update-immutable` edits `fullName`, `email`, `active`, or optional new password via `Sửa` (`PUT /api/v1/users/{id}`) while keeping `username` and `role` disabled/immutable.
- `users-lock-unlock` locks or unlocks another user via `Khóa` / `Mở khóa` with confirmation modal `Xác nhận khóa tài khoản`, syncs `instructors.active` / `students.status`, and immediately rejects logins (`401 ACCOUNT_DISABLED`) and active Bearer tokens (`401 UNAUTHORIZED`).
- `users-self-guard` marks the signed-in admin row with badge `Bạn` and disables self-deactivation on the row button and edit form.

## How to get to it (user POV)

- Sign in as `admin` (`TRAINING_ADMIN`), then click `Tài khoản` in `<nav aria-label="Điều hướng chính">` (or navigate directly to `http://localhost:5173/users`).
- Click `Tạo tài khoản` to open `Tạo tài khoản mới`.
- Click `Sửa` or `Khóa` / `Mở khóa` on any user row in the table.

## Driving it with browser and API

Preconditions:

- `doctor.ps1` reports `DOCTOR_OK`.
- Signed in as `admin` / `Demo@1234` on desktop viewport (`>= 1280px`).

- **List & self-guard.** Click `Tài khoản` in desktop `<nav aria-label="Điều hướng chính">`. URL becomes `http://localhost:5173/users`, H1 is `Quản lý tài khoản`, table lists the 4 seeded users (`admin`, `manager`, `instructor`, `student`), the `admin` row displays badge `Bạn`, and its `Khóa` button is disabled.
- **Filter & reset.** Select role `Học viên` in the role filter. Only `Lê Học Viên` (`@student`) remains visible. Click `Đặt lại` to restore all rows.
- **Create with profile auto-provisioning.** Click `Tạo tài khoản` to open `Tạo tài khoản mới`, fill `Họ và tên` (`Giảng Viên Verify`), `Tên đăng nhập` (`verify.inst01`), `Email` (`verify.inst01@training.local`), `Vai trò` (`Giảng viên` / `INSTRUCTOR`), `Mật khẩu` (`Pass@1234`), and click `Lưu tài khoản`. Status banner confirms `Đã tạo tài khoản @verify.inst01 thành công.`, and the new row shows `Hồ sơ GV #...` with status `Đang hoạt động`.
- **Edit with immutable identity.** Click `Sửa` on `@verify.inst01` to open `Chỉnh sửa tài khoản`. Confirm `Tên đăng nhập` and `Vai trò` are disabled, update `Họ và tên`, and click `Lưu thay đổi`. Table reflects the updated full name.
- **Lock, verify DB sync & blocked login.** Click `Khóa` on `@verify.inst01`, confirm dialog `Xác nhận khóa tài khoản` shows `Hủy` and `Khóa tài khoản`, and click `Khóa tài khoản`. Row status changes to `Đã khóa` and button changes to `Mở khóa`. Verify in PostgreSQL (`docker exec training-postgres psql -U postgres -d training_management -Atc "SELECT u.username, u.active, i.active FROM users u JOIN instructors i ON i.user_id = u.id WHERE u.username = 'verify.inst01';"`) that both `users.active` and `instructors.active` are `f`, and confirm `POST http://localhost:5173/api/v1/auth/login` with `verify.inst01` / `Pass@1234` returns HTTP `401` (`ACCOUNT_DISABLED`).
- **Cleanup test residue.** Delete the temporary profile and user from PostgreSQL so demo data returns to the 4 seeded accounts:
  `docker exec training-postgres psql -U postgres -d training_management -c "DELETE FROM instructors WHERE user_id IN (SELECT id FROM users WHERE username = 'verify.inst01'); DELETE FROM users WHERE username = 'verify.inst01';"`
- **Proof.** Capture a screenshot of `/users` after create/edit/lock plus the PostgreSQL query output and `401 ACCOUNT_DISABLED` response in `.scratch/verify-student-management/evidence/<run-id>/`.

## Gotchas

- Button text is `Tạo tài khoản` (toolbar), `Sửa` (row edit), `Khóa` / `Mở khóa` (row toggle), and `Đặt lại` (toolbar filter reset) — empty-state reset uses `Xóa bộ lọc`.
- Deleting a test user directly from `users` fails if a linked `instructors` or `students` row exists (`ON DELETE RESTRICT`); always delete the child profile row first.
- Never lock the only active `TRAINING_ADMIN` (`admin`) during a verification pass; the backend blocks both self-lock and locking the last active `TRAINING_ADMIN` with HTTP `409 CONFLICT`.
