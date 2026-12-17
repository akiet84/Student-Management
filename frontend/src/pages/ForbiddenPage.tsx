import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getDefaultRouteForRole } from '@/config/navigation';
import { useAuth } from '@/features/auth/AuthContext';

export function ForbiddenPage() {
  const { user } = useAuth();
  const homePath = user ? getDefaultRouteForRole(user.role) : '/login';

  return (
    <div className="mx-auto mt-10 max-w-lg">
      <Card>
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle>403 — Bạn không có quyền truy cập trang này</CardTitle>
          <CardDescription>
            Tài khoản hiện tại không được phân quyền mở chức năng vừa yêu cầu.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Link to={homePath}>
            <Button type="button">Quay về trang chính</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
