import * as React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  LogOut,
  Menu,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getNavigationForRole, getRoleDisplay, type NavItem } from '@/config/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/utils';

const NAV_ICONS: Record<NavItem['icon'], React.ComponentType<{ className?: string }>> = {
  dashboard: BarChart3,
  users: Users,
  courses: BookOpen,
  instructors: UserCheck,
  students: GraduationCap,
  classOfferings: CalendarDays,
  enrollments: ClipboardList,
};

export function AppShell() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (mobileMenuOpen) {
      if (typeof dialog.showModal === 'function' && !dialog.open) {
        dialog.showModal();
      }
    } else if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    }
  }, [mobileMenuOpen]);

  if (!user) {
    return null;
  }

  const navItems = getNavigationForRole(user.role);
  const roleDisplay = getRoleDisplay(user.role);

  function renderNavLinks(onNavigate?: () => void) {
    return (
      <nav aria-label="Điều hướng chính" className="space-y-1">
        {navItems.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-slate-700 hover:bg-accent hover:text-accent-foreground',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">Quản lý Đào tạo</p>
            <p className="truncate text-xs text-muted-foreground">Cổng nội bộ</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3">{renderNavLinks()}</div>
      </aside>

      {/* Mobile Drawer */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        aria-label="Menu điều hướng"
        onClose={() => setMobileMenuOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setMobileMenuOpen(false);
          }
        }}
        className="m-0 h-full max-h-none w-72 max-w-[85vw] bg-card p-0 shadow-xl backdrop:bg-slate-900/50 lg:hidden"
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <span className="text-sm font-bold text-foreground">Danh mục chức năng</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Đóng menu"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
        <div className="p-3">{renderNavLinks(() => setMobileMenuOpen(false))}</div>
      </dialog>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="lg:hidden"
              aria-label="Mở menu điều hướng"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
            <span className="text-sm font-semibold text-foreground lg:hidden">Quản lý Đào tạo</span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <div className="flex items-center gap-2 text-right">
              <span className="text-sm font-medium text-foreground">{user.fullName}</span>
              <Badge variant="default">{roleDisplay.label}</Badge>
              {roleDisplay.readOnly && <Badge variant="warning">Chỉ xem</Badge>}
            </div>

            <Button type="button" variant="outline" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Đăng xuất</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
