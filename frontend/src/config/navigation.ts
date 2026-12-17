import type { Role } from '@/types/auth';

export interface NavItem {
  to: string;
  label: string;
  icon:
    | 'dashboard'
    | 'users'
    | 'courses'
    | 'instructors'
    | 'students'
    | 'classOfferings'
    | 'enrollments';
  allowedRoles: readonly Role[];
}

export interface RoleDisplay {
  label: string;
  readOnly: boolean;
  defaultRoute: string;
}

const ROLE_DISPLAY: Record<Role, RoleDisplay> = {
  TRAINING_ADMIN: {
    label: 'Quản trị đào tạo',
    readOnly: false,
    defaultRoute: '/dashboard',
  },
  INSTRUCTOR: {
    label: 'Giảng viên',
    readOnly: false,
    defaultRoute: '/instructor/classes',
  },
  STUDENT: {
    label: 'Học viên',
    readOnly: false,
    defaultRoute: '/student/classes',
  },
  TRAINING_MANAGER: {
    label: 'Quản lý đào tạo',
    readOnly: true,
    defaultRoute: '/dashboard',
  },
};

export const NAV_ITEMS: readonly NavItem[] = [
  {
    to: '/dashboard',
    label: 'Tổng quan',
    icon: 'dashboard',
    allowedRoles: ['TRAINING_ADMIN', 'TRAINING_MANAGER'],
  },
  {
    to: '/users',
    label: 'Tài khoản',
    icon: 'users',
    allowedRoles: ['TRAINING_ADMIN'],
  },
  {
    to: '/courses',
    label: 'Khóa học',
    icon: 'courses',
    allowedRoles: ['TRAINING_ADMIN', 'TRAINING_MANAGER'],
  },
  {
    to: '/instructors',
    label: 'Giảng viên',
    icon: 'instructors',
    allowedRoles: ['TRAINING_ADMIN', 'TRAINING_MANAGER'],
  },
  {
    to: '/students',
    label: 'Học viên',
    icon: 'students',
    allowedRoles: ['TRAINING_ADMIN', 'TRAINING_MANAGER'],
  },
  {
    to: '/classes',
    label: 'Lớp học',
    icon: 'classOfferings',
    allowedRoles: ['TRAINING_ADMIN', 'TRAINING_MANAGER'],
  },
  {
    to: '/instructor/classes',
    label: 'Lớp giảng dạy',
    icon: 'classOfferings',
    allowedRoles: ['INSTRUCTOR'],
  },
  {
    to: '/student/classes',
    label: 'Lớp đang mở',
    icon: 'classOfferings',
    allowedRoles: ['STUDENT'],
  },
  {
    to: '/student/enrollments',
    label: 'Lớp học của tôi',
    icon: 'enrollments',
    allowedRoles: ['STUDENT'],
  },
];

export function getRoleDisplay(role: Role): RoleDisplay {
  return ROLE_DISPLAY[role];
}

export function getDefaultRouteForRole(role: Role): string {
  return ROLE_DISPLAY[role].defaultRoute;
}

export function getNavigationForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.allowedRoles.includes(role));
}

export function getAllowedRolesForPath(path: string): readonly Role[] {
  const matched = NAV_ITEMS.find((item) => item.to === path);
  if (!matched) {
    throw new Error(`No navigation role definition for path: ${path}`);
  }
  return matched.allowedRoles;
}

export function canRoleAccessPath(role: Role, pathname: string): boolean {
  const normalized = pathname.split('?')[0].split('#')[0];
  const matched = NAV_ITEMS.find(
    (item) => normalized === item.to || normalized.startsWith(`${item.to}/`),
  );
  if (!matched) {
    return false;
  }
  return matched.allowedRoles.includes(role);
}

export function resolvePostLoginPath(role: Role, locationState: unknown): string {
  const from =
    typeof (locationState as { from?: unknown } | null)?.from === 'string'
      ? (locationState as { from: string }).from
      : null;
  return from && canRoleAccessPath(role, from) ? from : getDefaultRouteForRole(role);
}
