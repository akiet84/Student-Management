import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { getAllowedRolesForPath } from '@/config/navigation';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import {
  PublicOnlyRoute,
  RequireAuth,
  RequireRole,
  RoleHomeRedirect,
} from '@/features/auth/RouteGuards';
import { ModulePlaceholderPage } from '@/pages/ModulePlaceholderPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<RoleHomeRedirect />} />

          <Route element={<RequireRole allowedRoles={getAllowedRolesForPath('/dashboard')} />}>
            <Route
              path="/dashboard"
              element={
                <ModulePlaceholderPage
                  title="Tổng quan đào tạo"
                  description="Theo dõi số liệu khóa học, lớp học, tỷ lệ lấp đầy và kết quả hoàn thành."
                />
              }
            />
          </Route>

          <Route element={<RequireRole allowedRoles={getAllowedRolesForPath('/users')} />}>
            <Route
              path="/users"
              element={
                <ModulePlaceholderPage
                  title="Quản lý tài khoản"
                  description="Tạo mới, cập nhật và khóa/mở khóa tài khoản người dùng trong tổ chức."
                />
              }
            />
          </Route>

          <Route element={<RequireRole allowedRoles={getAllowedRolesForPath('/courses')} />}>
            <Route
              path="/courses"
              element={
                <ModulePlaceholderPage
                  title="Danh mục khóa học"
                  description="Quản lý khóa học và quy tắc hoàn thành theo từng chương trình đào tạo."
                />
              }
            />
          </Route>

          <Route element={<RequireRole allowedRoles={getAllowedRolesForPath('/instructors')} />}>
            <Route
              path="/instructors"
              element={
                <ModulePlaceholderPage
                  title="Hồ sơ giảng viên"
                  description="Quản lý thông tin giảng viên và danh sách khóa học đủ điều kiện giảng dạy."
                />
              }
            />
          </Route>

          <Route element={<RequireRole allowedRoles={getAllowedRolesForPath('/students')} />}>
            <Route
              path="/students"
              element={
                <ModulePlaceholderPage
                  title="Hồ sơ học viên"
                  description="Tra cứu thông tin và trạng thái hoạt động của học viên trong hệ thống."
                />
              }
            />
          </Route>

          <Route element={<RequireRole allowedRoles={getAllowedRolesForPath('/classes')} />}>
            <Route
              path="/classes"
              element={
                <ModulePlaceholderPage
                  title="Quản lý lớp học"
                  description="Tạo lớp mở theo kỳ, xếp buổi học, phân công giảng viên và xác nhận hoàn thành."
                />
              }
            />
          </Route>

          <Route
            element={<RequireRole allowedRoles={getAllowedRolesForPath('/instructor/classes')} />}
          >
            <Route
              path="/instructor/classes"
              element={
                <ModulePlaceholderPage
                  title="Lớp giảng dạy"
                  description="Xem danh sách lớp được phân công, điểm danh buổi học và nhập kết quả đánh giá."
                />
              }
            />
          </Route>

          <Route
            element={<RequireRole allowedRoles={getAllowedRolesForPath('/student/classes')} />}
          >
            <Route
              path="/student/classes"
              element={
                <ModulePlaceholderPage
                  title="Lớp đang mở đăng ký"
                  description="Xem lịch học, số chỗ còn trống và đăng ký tham gia các lớp đang mở."
                />
              }
            />
          </Route>

          <Route
            element={<RequireRole allowedRoles={getAllowedRolesForPath('/student/enrollments')} />}
          >
            <Route
              path="/student/enrollments"
              element={
                <ModulePlaceholderPage
                  title="Lớp học của tôi"
                  description="Theo dõi tiến độ chuyên cần, kết quả đánh giá và quản lý đăng ký học."
                />
              }
            />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
