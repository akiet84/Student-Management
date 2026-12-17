import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getDefaultRouteForRole } from '@/config/navigation';
import { useAuth } from '@/features/auth/AuthContext';

export function NotFoundPage() {
  const { user } = useAuth();
  const homePath = user ? getDefaultRouteForRole(user.role) : '/login';

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle>404 — Không tìm thấy trang</CardTitle>
          <CardDescription>Đường dẫn bạn truy cập không tồn tại.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link to={homePath}>
            <Button type="button">Quay về trang chính</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
