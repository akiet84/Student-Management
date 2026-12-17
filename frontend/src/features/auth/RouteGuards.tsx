import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { getDefaultRouteForRole, resolvePostLoginPath } from '@/config/navigation';
import { ForbiddenPage } from '@/pages/ForbiddenPage';
import type { Role } from '@/types/auth';
import { useAuth } from './AuthContext';

function AuthLoadingState({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <p role="status" className="text-sm font-medium text-muted-foreground">
        {message}
      </p>
    </div>
  );
}

function AuthErrorState({
  message,
  onRetry,
  onLogout,
}: {
  message: string;
  onRetry: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-4 rounded-lg border bg-card p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-foreground">Không thể xác thực phiên làm việc</h1>
        <Alert variant="destructive">{message}</Alert>
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={onLogout}>
            Đăng xuất
          </Button>
          <Button type="button" onClick={onRetry}>
            Thử lại
          </Button>
        </div>
      </div>
    </div>
  );
}

export function RequireAuth() {
  const { status, errorMessage, retryAuth, logout } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <AuthLoadingState message="Đang xác thực phiên đăng nhập..." />;
  }

  if (status === 'error') {
    return (
      <AuthErrorState
        message={errorMessage ?? 'Không thể kết nối tới máy chủ. Vui lòng thử lại.'}
        onRetry={retryAuth}
        onLogout={logout}
      />
    );
  }

  if (status === 'unauthenticated') {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  return <Outlet />;
}

export function RequireRole({ allowedRoles }: { allowedRoles: readonly Role[] }) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return <ForbiddenPage />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <AuthLoadingState message="Đang kiểm tra trạng thái đăng nhập..." />;
  }

  if (status === 'authenticated' && user) {
    return <Navigate to={resolvePostLoginPath(user.role, location.state)} replace />;
  }

  return <Outlet />;
}

export function RoleHomeRedirect() {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}
