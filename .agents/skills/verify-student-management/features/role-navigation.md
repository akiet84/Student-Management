# Role-based navigation

Role-based navigation routes each authenticated role to its default landing page and renders only the sidebar links and badges permitted for that role.

## Sub-features

- `nav-admin` redirects `admin` to `/dashboard` and shows 6 links (`Tổng quan`, `Tài khoản`, `Khóa học`, `Giảng viên`, `Học viên`, `Lớp học`).
- `nav-manager` redirects `manager` to `/dashboard`, shows 5 links (no `Tài khoản`), and displays the `Chỉ xem` badge.
- `nav-instructor` redirects `instructor` to `/instructor/classes` and shows 1 link (`Lớp giảng dạy`).
- `nav-student` redirects `student` to `/student/classes` and shows 2 links (`Lớp đang mở`, `Lớp học của tôi`).
- `nav-mobile-drawer` opens `#mobile-nav-drawer` on narrow viewports (`< 1024px`).

## How to get to it (user POV)

- Sign in as `admin`, `manager`, `instructor`, or `student` on `/login`.
- Click any link in `<nav aria-label="Điều hướng chính">`.
- On viewports narrower than `1024px`, click the button `aria-label="Mở menu điều hướng"`.

## Driving it with browser and API

Preconditions:

- `doctor.ps1` reports `DOCTOR_OK`.
- Start each role check from `/login` (click `Đăng xuất` between roles).

- **Admin view (`nav-admin`).** Log in as `admin` / `Demo@1234`. Browser lands on `/dashboard`; header shows `Nguyễn Quản Trị` and badge `Quản trị đào tạo` (no `Chỉ xem`); desktop sidebar `<nav aria-label="Điều hướng chính">` contains all 6 links (`Tổng quan`, `Tài khoản`, `Khóa học`, `Giảng viên`, `Học viên`, `Lớp học`). Click `Tài khoản` to verify `/users` renders the live `Quản lý tài khoản` CRUD page, then click `Đăng xuất`.
- **Manager read-only view.** Log in as `manager` / `Demo@1234` (safe after logging out from `/users` because `/users` is forbidden for `TRAINING_MANAGER`, so post-login redirect falls back to `/dashboard`). Browser lands on `/dashboard`; header shows `Phạm Quản Lý`, badge `Quản lý đào tạo`, and badge `Chỉ xem`; desktop sidebar `<nav aria-label="Điều hướng chính">` shows 5 links and does not contain `Tài khoản`.
- **Instructor view.** Log out, then log in as `instructor` / `Demo@1234`. Browser lands on `/instructor/classes`; sidebar shows only `Lớp giảng dạy`.
- **Student view.** Log out, then log in as `student` / `Demo@1234`. Browser lands on `/student/classes`; sidebar shows `Lớp đang mở` and `Lớp học của tôi`. Click `Lớp học của tôi` to navigate to `/student/enrollments`.
- **Mobile drawer.** Resize viewport to `390x844`, click `aria-label="Mở menu điều hướng"`. Dialog `Menu điều hướng` opens with navigation links; click `aria-label="Đóng menu"` to close it.
- **Proof.** Capture screenshots of the `manager` view (showing `Chỉ xem` badge) and `student` view, and record the observed sidebar links per role.

## Gotchas

- `/users` now renders the real `UsersPage` (`Quản lý tài khoản` CRUD UI, see [Admin user management](./admin-user-management.md)). The other 8 module routes (`/dashboard`, `/courses`, `/instructors`, `/students`, `/classes`, `/instructor/classes`, `/student/classes`, `/student/enrollments`) currently render `ModulePlaceholderPage` with title and description.
- Desktop sidebar is hidden below `lg` (`1024px`); use the mobile menu button (`aria-label="Mở menu điều hướng"`) on narrow viewports.
- Two `<nav aria-label="Điều hướng chính">` elements exist in the DOM (one inside desktop `<aside>`, one inside `<dialog id="mobile-nav-drawer">`); scope selectors to the visible `<aside>` or open `#mobile-nav-drawer`.
- Clicking `Đăng xuất` redirects to `/login` with `location.state.from` set to the previous path; logging in immediately as another role allowed on that same path returns to `from` instead of its default route. Navigate directly to `/login` (or log out from a role-exclusive route) when testing default-route landing.
