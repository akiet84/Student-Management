import * as React from 'react';
import { CheckCircle2, Lock, Pencil, Plus, RotateCcw, Search, Unlock } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getRoleDisplay } from '@/config/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { getStoredToken } from '@/features/auth/auth-storage';
import { ApiError, createApiClient } from '@/lib/api-client';
import type { Role } from '@/types/auth';
import type { CreateUserInput, UpdateUserInput, UserAccount } from '@/types/user';
import { UserFormDialog } from './UserFormDialog';
import { UserStatusConfirmDialog } from './UserStatusConfirmDialog';
import { createUsersApi, type UsersApi } from './users-api';
import { mapUserApiError } from './user-form-validation';

export interface UsersPageProps {
  usersApi?: UsersApi;
}

type RoleFilterValue = Role | 'ALL';
type StatusFilterValue = 'ALL' | 'ACTIVE' | 'INACTIVE';

const ROLE_OPTIONS: Array<{ value: RoleFilterValue; label: string }> = [
  { value: 'ALL', label: 'Tất cả vai trò' },
  { value: 'TRAINING_ADMIN', label: 'Quản trị đào tạo' },
  { value: 'INSTRUCTOR', label: 'Giảng viên' },
  { value: 'STUDENT', label: 'Học viên' },
  { value: 'TRAINING_MANAGER', label: 'Quản lý đào tạo' },
];

export function UsersPage({ usersApi: injectedUsersApi }: UsersPageProps) {
  const { user: currentUser, logout, syncCurrentUser } = useAuth();

  const usersApi = React.useMemo(() => {
    if (injectedUsersApi) {
      return injectedUsersApi;
    }
    const client = createApiClient({
      baseUrl: '/api/v1',
      getToken: getStoredToken,
      onUnauthorized: logout,
    });
    return createUsersApi(client);
  }, [injectedUsersApi, logout]);

  const [roleFilter, setRoleFilter] = React.useState<RoleFilterValue>('ALL');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilterValue>('ALL');
  const [searchInput, setSearchInput] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const [accounts, setAccounts] = React.useState<UserAccount[]>([]);
  const [settledQueryKey, setSettledQueryKey] = React.useState('');
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const queryKey = `${roleFilter}|${statusFilter}|${debouncedSearch}|${reloadNonce}`;
  const loading = settledQueryKey !== queryKey;

  const [formState, setFormState] = React.useState<
    | { open: false }
    | { open: true; mode: 'create'; user: null }
    | { open: true; mode: 'edit'; user: UserAccount }
  >({ open: false });

  const [confirmTarget, setConfirmTarget] = React.useState<UserAccount | null>(null);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);
  const [togglingUserId, setTogglingUserId] = React.useState<number | null>(null);

  React.useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) {
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, trimmed ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  React.useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    usersApi
      .listUsers(
        {
          role: roleFilter,
          active: statusFilter === 'ALL' ? 'ALL' : statusFilter === 'ACTIVE',
          search: debouncedSearch,
        },
        controller.signal,
      )
      .then((rows) => {
        if (cancelled) return;
        setAccounts(rows);
        setLoadError(null);
        setSettledQueryKey(queryKey);
      })
      .catch((err: unknown) => {
        if (cancelled || controller.signal.aborted) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : 'Không thể tải danh sách tài khoản. Vui lòng thử lại.',
        );
        setSettledQueryKey(queryKey);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [usersApi, roleFilter, statusFilter, debouncedSearch, queryKey]);

  const hasActiveFilter =
    roleFilter !== 'ALL' || statusFilter !== 'ALL' || searchInput.trim().length > 0;

  function handleClearFilters() {
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setSearchInput('');
    setDebouncedSearch('');
  }

  async function handleCreateUser(payload: CreateUserInput) {
    const created = await usersApi.createUser(payload);
    setStatusMessage(`Đã tạo tài khoản @${created.username} thành công.`);
    setReloadNonce((n) => n + 1);
  }

  async function handleUpdateUser(userId: number, payload: UpdateUserInput) {
    const updated = await usersApi.updateUser(userId, payload);
    syncCurrentUser(updated);
    setStatusMessage(`Đã cập nhật tài khoản @${updated.username} thành công.`);
    setReloadNonce((n) => n + 1);
  }

  async function handleConfirmStatusToggle() {
    if (!confirmTarget || togglingUserId !== null) return;

    const targetActive = !confirmTarget.active;
    setTogglingUserId(confirmTarget.id);
    setConfirmError(null);

    try {
      const updated = await usersApi.updateUser(confirmTarget.id, {
        email: confirmTarget.email,
        fullName: confirmTarget.fullName,
        active: targetActive,
      });
      setAccounts((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row)),
      );
      setStatusMessage(
        updated.active
          ? `Đã mở khóa tài khoản @${updated.username}.`
          : `Đã khóa tài khoản @${updated.username}.`,
      );
      setConfirmTarget(null);
      setReloadNonce((n) => n + 1);
    } catch (err) {
      const mapped = mapUserApiError(err);
      setConfirmError(
        mapped.formError ?? 'Không thể cập nhật trạng thái tài khoản. Vui lòng thử lại.',
      );
    } finally {
      setTogglingUserId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Quản lý tài khoản</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tạo mới, cập nhật thông tin và khóa/mở khóa tài khoản người dùng trong hệ thống.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setFormState({ open: true, mode: 'create', user: null })}
          className="self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tạo tài khoản</span>
        </Button>
      </div>

      {statusMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
        >
          {statusMessage}
        </div>
      ) : null}

      <Card className="p-4">
        <div role="search" aria-label="Tìm kiếm và lọc tài khoản">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_13rem_12rem_auto]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Tìm kiếm tài khoản"
                placeholder="Tìm theo tên, tên đăng nhập hoặc email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9"
              />
            </div>

            <select
              aria-label="Vai trò"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilterValue)}
              className="flex h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Trạng thái"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilterValue)}
              className="flex h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Đã khóa</option>
            </select>

            {hasActiveFilter && (
              <Button
                type="button"
                variant="outline"
                onClick={handleClearFilters}
                className="h-11"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Đặt lại</span>
              </Button>
            )}
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Đang tải danh sách tài khoản...
        </Card>
      ) : loadError ? (
        <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-3">
          <span>{loadError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Thử lại
          </Button>
        </Alert>
      ) : accounts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 p-8 text-center">
          <p className="text-sm text-muted-foreground">
            {hasActiveFilter
              ? 'Không tìm thấy tài khoản nào phù hợp với bộ lọc.'
              : 'Chưa có tài khoản nào trong hệ thống.'}
          </p>
          {hasActiveFilter && (
            <Button type="button" variant="outline" size="sm" onClick={handleClearFilters}>
              Xóa bộ lọc
            </Button>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="users-table-caption"
            className="users-table-wrapper"
          >
            <table className="responsive-users-table w-full border-collapse text-left text-sm">
              <caption id="users-table-caption" className="sr-only">
                Danh sách tài khoản người dùng
              </caption>
              <thead className="border-b bg-muted/50 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Tài khoản
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Email
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Vai trò
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Hồ sơ liên kết
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {accounts.map((account) => {
                  const roleDisplay = getRoleDisplay(account.role);
                  const isSelf = currentUser?.id === account.id;
                  const isRowToggling = togglingUserId === account.id;
                  const linkedProfile = formatLinkedProfile(account);

                  return (
                    <tr key={account.id} className="hover:bg-muted/30">
                      <th scope="row" data-label="Tài khoản" className="px-4 py-3 font-normal">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">{account.fullName}</span>
                          {isSelf && <Badge variant="secondary">Bạn</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground">@{account.username}</div>
                      </th>

                      <td data-label="Email" className="px-4 py-3 text-foreground">
                        {account.email}
                      </td>

                      <td data-label="Vai trò" className="px-4 py-3">
                        <Badge variant={account.role === 'TRAINING_MANAGER' ? 'warning' : 'default'}>
                          {roleDisplay.label}
                        </Badge>
                      </td>

                      <td data-label="Hồ sơ liên kết" className="px-4 py-3 text-muted-foreground">
                        {linkedProfile}
                      </td>

                      <td data-label="Trạng thái" className="px-4 py-3">
                        {account.active ? (
                          <Badge variant="success" className="gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Đang hoạt động</span>
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="gap-1">
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Đã khóa</span>
                          </Badge>
                        )}
                      </td>

                      <td data-label="Thao tác" className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isRowToggling}
                            onClick={() =>
                              setFormState({ open: true, mode: 'edit', user: account })
                            }
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Sửa</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isSelf || isRowToggling}
                            onClick={() => {
                              setConfirmError(null);
                              setConfirmTarget(account);
                            }}
                            title={
                              isSelf
                                ? 'Không thể tự khóa tài khoản đang đăng nhập'
                                : undefined
                            }
                          >
                            {account.active ? (
                              <>
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Khóa</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Mở khóa</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <UserFormDialog
        open={formState.open}
        mode={formState.open ? formState.mode : 'create'}
        initialUser={formState.open ? formState.user : null}
        isSelfEdit={Boolean(formState.open && formState.user && currentUser?.id === formState.user.id)}
        onClose={() => setFormState({ open: false })}
        onCreate={handleCreateUser}
        onUpdate={handleUpdateUser}
      />

      <UserStatusConfirmDialog
        user={confirmTarget}
        busy={togglingUserId !== null}
        errorMessage={confirmError}
        onClose={() => {
          setConfirmTarget(null);
          setConfirmError(null);
        }}
        onConfirm={handleConfirmStatusToggle}
      />
    </div>
  );
}

function formatLinkedProfile(account: UserAccount): string {
  if (account.instructorId !== null) {
    return `Hồ sơ GV #${account.instructorId}`;
  }
  if (account.studentId !== null) {
    return `Hồ sơ HV #${account.studentId}`;
  }
  return '—';
}
