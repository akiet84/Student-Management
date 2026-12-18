import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/App';
import { ApiError } from '@/lib/api-client';
import type { AuthApi } from './auth-api';
import { clearStoredToken, getStoredToken, setStoredToken } from './auth-storage';
import { AuthProvider } from './AuthContext';

function renderApp(initialPath: string, authApi: AuthApi) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider authApi={authApi}>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Frontend Auth & Role-Guarded App Shell', () => {
  beforeEach(() => {
    clearStoredToken();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirects unauthenticated users to Vietnamese login without self-register and logs in as Admin', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      login: vi.fn().mockResolvedValue({
        accessToken: 'jwt-admin',
        tokenType: 'Bearer',
        expiresIn: 86400,
        user: {
          id: 1,
          username: 'admin',
          email: 'admin@training.local',
          fullName: 'Nguyễn Quản Trị',
          role: 'TRAINING_ADMIN',
          active: true,
          instructorId: null,
          studentId: null,
        },
      }),
      getCurrentUser: vi.fn(),
    };

    renderApp('/users', authApi);

    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.queryByText(/đăng ký tài khoản/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /đăng ký/i })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/tên đăng nhập hoặc email/i), 'admin');
    await user.type(screen.getByLabelText(/^mật khẩu/i), 'Demo@1234');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() => {
      expect(getStoredToken()).toBe('jwt-admin');
    });

    expect(await screen.findByText('Nguyễn Quản Trị')).toBeInTheDocument();
    expect(within(screen.getByRole('banner')).getByText('Quản trị đào tạo')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Quản lý tài khoản' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tài khoản' })).toHaveAttribute('aria-current', 'page');
  });

  it('displays Vietnamese error alert when credentials are invalid', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      login: vi.fn().mockRejectedValue(
        new ApiError(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập/email hoặc mật khẩu không đúng.'),
      ),
      getCurrentUser: vi.fn(),
    };

    renderApp('/login', authApi);

    await user.type(screen.getByLabelText(/tên đăng nhập hoặc email/i), 'admin');
    await user.type(screen.getByLabelText(/^mật khẩu/i), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tên đăng nhập/email hoặc mật khẩu không đúng.',
    );
    expect(getStoredToken()).toBeNull();
  });

  it('rehydrates TRAINING_MANAGER session with read-only badge and hides admin-only menu', async () => {
    setStoredToken('jwt-manager');
    const authApi: AuthApi = {
      login: vi.fn(),
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 4,
        username: 'manager',
        email: 'manager@training.local',
        fullName: 'Phạm Quản Lý',
        role: 'TRAINING_MANAGER',
        active: true,
        instructorId: null,
        studentId: null,
      }),
    };

    renderApp('/dashboard', authApi);

    expect(await screen.findByText('Phạm Quản Lý')).toBeInTheDocument();
    expect(screen.getByText('Chỉ xem')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tổng quan' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Tài khoản' })).not.toBeInTheDocument();
  });

  it('shows Vietnamese 403 page when authenticated role accesses unauthorized route and supports logout', async () => {
    const user = userEvent.setup();
    setStoredToken('jwt-student');
    const authApi: AuthApi = {
      login: vi.fn(),
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 3,
        username: 'student',
        email: 'student@training.local',
        fullName: 'Lê Học Viên',
        role: 'STUDENT',
        active: true,
        instructorId: null,
        studentId: 1,
      }),
    };

    renderApp('/users', authApi);

    expect(
      await screen.findByRole('heading', { name: /không có quyền truy cập/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /đăng xuất/i }));

    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(getStoredToken()).toBeNull();
  });

  it('redirects safely to role default route after login if deep-linked route is forbidden for that role', async () => {
    const user = userEvent.setup();
    const authApi: AuthApi = {
      login: vi.fn().mockResolvedValue({
        accessToken: 'jwt-student',
        tokenType: 'Bearer',
        expiresIn: 86400,
        user: {
          id: 3,
          username: 'student',
          email: 'student@training.local',
          fullName: 'Lê Học Viên',
          role: 'STUDENT',
          active: true,
          instructorId: null,
          studentId: 1,
        },
      }),
      getCurrentUser: vi.fn(),
    };

    renderApp('/users', authApi);
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/tên đăng nhập hoặc email/i), 'student');
    await user.type(screen.getByLabelText(/^mật khẩu/i), 'Demo@1234');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByText('Lê Học Viên')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /không có quyền truy cập/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lớp đang mở' })).toHaveAttribute('aria-current', 'page');
  });

  it('preserves stored JWT on transient network/5xx error during /auth/me and recovers on retry', async () => {
    const user = userEvent.setup();
    setStoredToken('jwt-admin');
    const getCurrentUser = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError(0, 'NETWORK_ERROR', 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.'),
      )
      .mockResolvedValueOnce({
        id: 1,
        username: 'admin',
        email: 'admin@training.local',
        fullName: 'Nguyễn Quản Trị',
        role: 'TRAINING_ADMIN',
        active: true,
        instructorId: null,
        studentId: null,
      });

    const authApi: AuthApi = {
      login: vi.fn(),
      getCurrentUser,
    };

    renderApp('/users', authApi);

    expect(await screen.findByRole('alert')).toHaveTextContent('Không thể kết nối tới máy chủ');
    expect(getStoredToken()).toBe('jwt-admin');

    await user.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await screen.findByText('Nguyễn Quản Trị')).toBeInTheDocument();
    expect(getStoredToken()).toBe('jwt-admin');
  });

  it('clears stored JWT and redirects to login when /auth/me rejects with 401', async () => {
    setStoredToken('jwt-expired');
    const authApi: AuthApi = {
      login: vi.fn(),
      getCurrentUser: vi
        .fn()
        .mockRejectedValue(
          new ApiError(401, 'UNAUTHORIZED', 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.'),
        ),
    };

    renderApp('/users', authApi);

    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(getStoredToken()).toBeNull();
  });
});
