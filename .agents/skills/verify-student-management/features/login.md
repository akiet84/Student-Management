# Login

Login authenticates a user by username or email and password, validates required inputs, surfaces Vietnamese-mapped error alerts on invalid or deactivated credentials, and redirects authenticated users to their requested permitted route (`location.state.from`) or their role's default route.

## Sub-features

- `login-validation` shows inline Vietnamese validation errors when submitting empty identifier or password.
- `login-password-toggle` toggles `#password` visibility between masked and plain text.
- `login-invalid` displays a Vietnamese error alert mapped from backend error codes (`INVALID_CREDENTIALS`, `ACCOUNT_DISABLED`) when credentials are wrong or deactivated.
- `login-demo-fill` populates `#identifier` and `#password` from the dev demo account buttons.
- `login-success` authenticates via `POST /api/v1/auth/login`, stores the session, and redirects via `resolvePostLoginPath` (to permitted `location.state.from` or the role's default route).

## How to get to it (user POV)

- Navigate directly to `http://localhost:5173/login`.
- Visit `http://localhost:5173/` or any protected route while unauthenticated (redirects to `/login`).

## Driving it with browser and API

Preconditions:

- `doctor.ps1` reports `DOCTOR_OK`.
- Browser starts on `http://localhost:5173/login` with no active session (if already signed in, click `Đăng xuất` first).

- **Empty validation.** Click the `Đăng nhập` submit button with empty fields. Inline errors `Vui lòng nhập tên đăng nhập hoặc email.` and `Vui lòng nhập mật khẩu.` appear.
- **Password toggle.** Fill `#password` with `WrongPass123` and click the button with `aria-label="Hiện mật khẩu"`. `#password` type changes to `text` and `aria-label` changes to `Ẩn mật khẩu`.
- **Invalid email login.** Fill `#identifier` with `admin@training.local` and `#password` with `WrongPass123`, then click `Đăng nhập`. A destructive `role="alert"` appears with `Tên đăng nhập/email hoặc mật khẩu không đúng.` (frontend-mapped from backend `401 INVALID_CREDENTIALS`) and URL stays `/login`.
- **Demo quick-fill & login.** Click the demo button `Quản trị đào tạo` (populates `admin` / `Demo@1234` without submitting), then click `Đăng nhập`. Browser redirects to `http://localhost:5173/dashboard`, header displays `Nguyễn Quản Trị` and badge `Quản trị đào tạo`.
- **Confirm email API session.** Run `POST http://localhost:5173/api/v1/auth/login` with `{"identifier":"admin@training.local","password":"Demo@1234"}` and `GET http://localhost:5173/api/v1/auth/me` with the returned Bearer `accessToken`. Response returns `username: "admin"`, `email: "admin@training.local"`, `role: "TRAINING_ADMIN"`, and `active: true`.
- **Proof.** Capture the authenticated `/dashboard` screenshot and save UTF-8 `/api/v1/auth/me` JSON output in `.scratch/verify-student-management/evidence/<run-id>/`.

## Gotchas

- Demo account quick-fill buttons only render when `import.meta.env.DEV` is true (Vite dev server, not `vite preview` production build).
- Clicking a demo button only fills the inputs; you must still click `Đăng nhập` to submit.
- In `LoginPage`, the form uses `noValidate`, so validation is handled in React rather than browser native tooltips.
- The `browser` subagent sandbox blocks direct `localStorage` JS calls, redacts `#password` values, and may withhold screenshots on `/login` as a sensitive page; verify logged-out state via UI redirect and capture screenshot proof on `/dashboard`.
- In Windows PowerShell 5.1, use `curl.exe -s` (or read raw UTF-8 bytes) when saving `/api/v1/auth/me` JSON so Vietnamese characters (`Nguyễn Quản Trị`) are not mojibaked.
