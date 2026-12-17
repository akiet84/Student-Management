import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getRoleDisplay } from '@/config/navigation';
import { useAuth } from '@/features/auth/AuthContext';

interface ModulePlaceholderPageProps {
  title: string;
  description: string;
}

export function ModulePlaceholderPage({ title, description }: ModulePlaceholderPageProps) {
  const { user } = useAuth();
  const isReadOnly = user ? getRoleDisplay(user.role).readOnly : false;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Khung ứng dụng đã sẵn sàng</CardTitle>
          <CardDescription>
            Phiên đăng nhập và phân quyền điều hướng cho phân hệ này đã được kích hoạt.
            {isReadOnly ? ' Chế độ chỉ xem đang được áp dụng cho tài khoản của bạn.' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Chức năng nghiệp vụ chi tiết sẽ được bổ sung ở các bước tiếp theo của hệ thống.
        </CardContent>
      </Card>
    </div>
  );
}
