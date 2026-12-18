# Logout

Logout clears the active authentication session from client state and returns the user to `/login`, preventing further access to protected routes.

## Sub-features

- `logout-redirect` signs out when clicking `Đăng xuất` in the header and navigates to `/login`.
- `logout-session-clear` prevents revisiting protected routes like `/dashboard` after logging out.

## How to get to it (user POV)

- Click the `Đăng xuất` button in the top-right header of `AppShell` (present on all authenticated pages).
- If `/api/v1/auth/me` fails with a non-401 error while a stored token exists, click `Đăng xuất` inside the `AuthErrorState` recovery screen (`Không thể xác thực phiên làm việc`).

## Driving it with browser and API

Preconditions:

- `doctor.ps1` reports `DOCTOR_OK`.
- User is logged in (e.g., as `admin` on `/dashboard`).

- **Click logout.** Click the button `Đăng xuất` in the header. Browser navigates to `http://localhost:5173/login` and shows the `Đăng nhập` form.
- **Verify protected route blocked.** Navigate to `http://localhost:5173/dashboard`. Browser redirects back to `http://localhost:5173/login`.
- **Proof.** Capture a screenshot after clicking `Đăng xuất` showing `/login`, and verify `/dashboard` redirects to `/login`.

## Gotchas

- JWT tokens are stateless on the backend; clicking `Đăng xuất` sends no backend HTTP request and clears `tms_access_token` client-side only (any previously captured JWT remains accepted by `/api/v1/auth/me` until expiry or account deactivation).
- Because `RequireAuth` redirects to `/login` with `state={{ from }}` when `status` becomes `unauthenticated`, logging out from a non-default route and logging back in with a role allowed on that route returns to `from` rather than the role's default route.
