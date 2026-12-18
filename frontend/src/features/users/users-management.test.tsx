import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import type { AuthApi } from '@/features/auth/auth-api';
import { clearStoredToken, setStoredToken } from '@/features/auth/auth-storage';
import { ApiError } from '@/lib/api-client';
import type { CurrentUser } from '@/types/auth';
import type { UserAccount } from '@/types/user';
import { UsersPage } from './UsersPage';
import type { UsersApi } from './users-api';

const ADMIN_USER: CurrentUser = {
  id: 1,
  username: 'admin',
  email: 'admin@training.local',
  fullName: 'Nguyễn Quản Trị',
  role: 'TRAINING_ADMIN',
  active: true,
  instructorId: null,
  studentId: null,
};

const SEED_USERS: UserAccount[] = [
  {
    id: 1,
    username: 'admin',
    email: 'admin@training.local',
    fullName: 'Nguyễn Quản Trị',
    role: 'TRAINING_ADMIN',
    active: true,
    instructorId: null,
    studentId: null,
    createdAt: '2026-12-18T08:00:00Z',
    updatedAt: '2026-12-18T08:00:00Z',
  },
  {
    id: 2,
    username: 'instructor',
    email: 'instructor@training.local',
    fullName: 'Trần Giảng Viên',
    role: 'INSTRUCTOR',
    active: true,
    instructorId: 1,
    studentId: null,
    createdAt: '2026-12-18T08:05:00Z',
    updatedAt: '2026-12-18T08:05:00Z',
  },
  {
    id: 3,
    username: 'student_locked',
    email: 'student.locked@training.local',
    fullName: 'Lê Học Viên',
    role: 'STUDENT',
    active: false,
    instructorId: null,
    studentId: 2,
    createdAt: '2026-12-18T08:10:00Z',
    updatedAt: '2026-12-18T08:10:00Z',
  },
];

function CurrentUserBannerSpy() {
  const { user } = useAuth();
  return <div data-testid="current-user-fullname">{user?.fullName ?? ''}</div>;
}

function renderUsersPage(usersApi: UsersApi, currentUser: CurrentUser = ADMIN_USER) {
  setStoredToken('jwt-admin');
  const authApi: AuthApi = {
    login: vi.fn(),
    getCurrentUser: vi.fn().mockResolvedValue(currentUser),
  };

  return render(
    <MemoryRouter>
      <AuthProvider authApi={authApi}>
        <CurrentUserBannerSpy />
        <UsersPage usersApi={usersApi} />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('UsersPage (TR01)', () => {
  beforeEach(() => {
    clearStoredToken();
  });

  it('displays account table in Vietnamese with role labels, linked profiles, statuses, and self-lock protection', async () => {
    const usersApi: UsersApi = {
      listUsers: vi.fn().mockResolvedValue(SEED_USERS),
      createUser: vi.fn(),
      updateUser: vi.fn(),
    };

    renderUsersPage(usersApi);

    expect(await screen.findByRole('heading', { name: 'Quản lý tài khoản' })).toBeInTheDocument();
    expect(await screen.findByText('Trần Giảng Viên')).toBeInTheDocument();

    const adminRow = screen.getByText('@admin').closest('tr')!;
    expect(within(adminRow).getByText('Bạn')).toBeInTheDocument();
    expect(within(adminRow).getByText('Quản trị đào tạo')).toBeInTheDocument();
    expect(within(adminRow).getByText('Đang hoạt động')).toBeInTheDocument();
    expect(within(adminRow).getByRole('button', { name: 'Khóa' })).toBeDisabled();

    const instructorRow = screen.getByText('@instructor').closest('tr')!;
    expect(within(instructorRow).getByText('Giảng viên')).toBeInTheDocument();
    expect(within(instructorRow).getByText('Hồ sơ GV #1')).toBeInTheDocument();

    const studentRow = screen.getByText('@student_locked').closest('tr')!;
    expect(within(studentRow).getByText('Học viên')).toBeInTheDocument();
    expect(within(studentRow).getByText('Hồ sơ HV #2')).toBeInTheDocument();
    expect(within(studentRow).getByText('Đã khóa')).toBeInTheDocument();
    expect(within(studentRow).getByRole('button', { name: 'Mở khóa' })).toBeEnabled();
  });

  it('filters by role/status, searches with debounce, clears empty filters, and retries on network failure', async () => {
    const user = userEvent.setup();
    const listUsers = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Không thể kết nối tới máy chủ.'))
      .mockResolvedValueOnce(SEED_USERS)
      .mockResolvedValueOnce([SEED_USERS[1]])
      .mockResolvedValueOnce([])
      .mockResolvedValue(SEED_USERS);

    const usersApi: UsersApi = {
      listUsers,
      createUser: vi.fn(),
      updateUser: vi.fn(),
    };

    renderUsersPage(usersApi);

    expect(await screen.findByRole('alert')).toHaveTextContent('Không thể kết nối tới máy chủ');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Trần Giảng Viên')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Vai trò'), 'INSTRUCTOR');
    await waitFor(() => {
      expect(listUsers).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'INSTRUCTOR' }),
        expect.any(AbortSignal),
      );
    });

    await user.type(screen.getByLabelText('Tìm kiếm tài khoản'), 'khongtontai');
    expect(await screen.findByText(/không tìm thấy tài khoản nào phù hợp/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Vai trò')).toHaveValue('ALL');
      expect(screen.getByLabelText('Tìm kiếm tài khoản')).toHaveValue('');
    });
    expect(await screen.findByText('Lê Học Viên')).toBeInTheDocument();
  });

  it('validates create dialog with focus management, creates INSTRUCTOR account, and updates list + status', async () => {
    const user = userEvent.setup();
    const createdInstructor: UserAccount = {
      id: 10,
      username: 'gv_linh',
      email: 'linh@training.local',
      fullName: 'Phạm Thị Linh',
      role: 'INSTRUCTOR',
      active: true,
      instructorId: 9,
      studentId: null,
      createdAt: '2026-12-18T09:00:00Z',
      updatedAt: '2026-12-18T09:00:00Z',
    };

    const listUsers = vi
      .fn()
      .mockResolvedValueOnce(SEED_USERS)
      .mockResolvedValueOnce([createdInstructor, ...SEED_USERS]);
    const createUser = vi.fn().mockResolvedValue(createdInstructor);

    renderUsersPage({
      listUsers,
      createUser,
      updateUser: vi.fn(),
    });

    expect(await screen.findByText('Trần Giảng Viên')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu tài khoản' }));
    const fullNameInput = within(dialog).getByLabelText(/họ và tên/i);
    expect(fullNameInput).toHaveAttribute('aria-invalid', 'true');
    expect(document.activeElement).toBe(fullNameInput);

    await user.type(fullNameInput, 'Phạm Thị Linh');
    await user.type(within(dialog).getByLabelText(/tên đăng nhập/i), 'gv_linh');
    await user.type(within(dialog).getByLabelText(/^email/i), 'linh@training.local');
    await user.selectOptions(within(dialog).getByLabelText(/^vai trò/i), 'INSTRUCTOR');
    await user.type(within(dialog).getByLabelText(/^mật khẩu/i), 'Pass@1234');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu tài khoản' }));

    await waitFor(() => {
      expect(createUser).toHaveBeenCalledWith({
        fullName: 'Phạm Thị Linh',
        username: 'gv_linh',
        email: 'linh@training.local',
        role: 'INSTRUCTOR',
        password: 'Pass@1234',
        active: true,
      });
    });

    expect(await screen.findByText('Hồ sơ GV #9')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/đã tạo tài khoản/i);
  });

  it('displays server 409 CONFLICT detail directly beneath the conflicting input', async () => {
    const user = userEvent.setup();
    const createUser = vi.fn().mockRejectedValue(
      new ApiError(409, 'CONFLICT', 'Username already exists', [
        { field: 'username', message: 'Username already exists' },
      ]),
    );

    renderUsersPage({
      listUsers: vi.fn().mockResolvedValue(SEED_USERS),
      createUser,
      updateUser: vi.fn(),
    });

    expect(await screen.findByText('Trần Giảng Viên')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/họ và tên/i), 'Trùng Tên');
    await user.type(within(dialog).getByLabelText(/tên đăng nhập/i), 'admin');
    await user.type(within(dialog).getByLabelText(/^email/i), 'new@training.local');
    await user.type(within(dialog).getByLabelText(/^mật khẩu/i), 'Pass@1234');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu tài khoản' }));

    expect(
      await within(dialog).findByText(/tên đăng nhập này đã tồn tại/i),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/tên đăng nhập/i)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('opens edit dialog with immutable username/role, updates self profile, and syncs AuthContext live', async () => {
    const user = userEvent.setup();
    const updatedAdmin: UserAccount = {
      ...SEED_USERS[0],
      fullName: 'Nguyễn Quản Trị Mới',
      updatedAt: '2026-12-18T09:10:00Z',
    };

    const listUsers = vi
      .fn()
      .mockResolvedValueOnce(SEED_USERS)
      .mockResolvedValueOnce([updatedAdmin, SEED_USERS[1], SEED_USERS[2]]);
    const updateUser = vi.fn().mockResolvedValue(updatedAdmin);

    renderUsersPage({
      listUsers,
      createUser: vi.fn(),
      updateUser,
    });

    expect(await screen.findByText('Trần Giảng Viên')).toBeInTheDocument();

    const adminRow = screen.getByText('@admin').closest('tr')!;
    await user.click(within(adminRow).getByRole('button', { name: 'Sửa' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText(/tên đăng nhập/i)).toBeDisabled();
    expect(within(dialog).getByLabelText(/^vai trò/i)).toBeDisabled();
    expect(within(dialog).getByLabelText(/đang hoạt động/i)).toBeDisabled();

    const fullNameInput = within(dialog).getByLabelText(/họ và tên/i);
    await user.clear(fullNameInput);
    await user.type(fullNameInput, 'Nguyễn Quản Trị Mới');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledWith(1, {
        email: 'admin@training.local',
        fullName: 'Nguyễn Quản Trị Mới',
        active: true,
      });
    });

    expect(screen.getByTestId('current-user-fullname')).toHaveTextContent('Nguyễn Quản Trị Mới');
    expect(screen.getByRole('status')).toHaveTextContent(/đã cập nhật tài khoản/i);
  });

  it('confirms locking an active account and updates its badge to locked', async () => {
    const user = userEvent.setup();
    const lockedInstructor: UserAccount = {
      ...SEED_USERS[1],
      active: false,
      updatedAt: '2026-12-18T09:15:00Z',
    };

    const listUsers = vi
      .fn()
      .mockResolvedValueOnce(SEED_USERS)
      .mockResolvedValueOnce([SEED_USERS[0], lockedInstructor, SEED_USERS[2]]);
    const updateUser = vi.fn().mockResolvedValue(lockedInstructor);

    renderUsersPage({
      listUsers,
      createUser: vi.fn(),
      updateUser,
    });

    expect(await screen.findByText('Trần Giảng Viên')).toBeInTheDocument();
    const instructorRow = screen.getByText('@instructor').closest('tr')!;
    await user.click(within(instructorRow).getByRole('button', { name: 'Khóa' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/chấm dứt ngay lập tức/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Khóa tài khoản' }));

    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledWith(2, {
        email: 'instructor@training.local',
        fullName: 'Trần Giảng Viên',
        active: false,
      });
    });

    await waitFor(() => {
      const updatedRow = screen.getByText('@instructor').closest('tr')!;
      expect(within(updatedRow).getByText('Đã khóa')).toBeInTheDocument();
      expect(within(updatedRow).getByRole('button', { name: 'Mở khóa' })).toBeEnabled();
    });
  });
});
