import { describe, expect, it } from 'vitest';
import {
  canRoleAccessPath,
  getDefaultRouteForRole,
  getNavigationForRole,
  getRoleDisplay,
} from './navigation';

describe('navigation registry', () => {
  it('provides role-tailored Vietnamese menus and default routes for all 4 roles', () => {
    expect(getDefaultRouteForRole('TRAINING_ADMIN')).toBe('/dashboard');
    expect(getDefaultRouteForRole('TRAINING_MANAGER')).toBe('/dashboard');
    expect(getDefaultRouteForRole('INSTRUCTOR')).toBe('/instructor/classes');
    expect(getDefaultRouteForRole('STUDENT')).toBe('/student/classes');

    const adminLabels = getNavigationForRole('TRAINING_ADMIN').map((item) => item.label);
    expect(adminLabels).toEqual([
      'Tổng quan',
      'Tài khoản',
      'Khóa học',
      'Giảng viên',
      'Học viên',
      'Lớp học',
    ]);

    const managerLabels = getNavigationForRole('TRAINING_MANAGER').map((item) => item.label);
    expect(managerLabels).toEqual([
      'Tổng quan',
      'Khóa học',
      'Giảng viên',
      'Học viên',
      'Lớp học',
    ]);
    expect(managerLabels).not.toContain('Tài khoản');

    expect(getNavigationForRole('INSTRUCTOR').map((item) => item.to)).toEqual([
      '/instructor/classes',
    ]);
    expect(getNavigationForRole('STUDENT').map((item) => item.to)).toEqual([
      '/student/classes',
      '/student/enrollments',
    ]);
  });

  it('enforces route access per role and marks TRAINING_MANAGER as read-only', () => {
    expect(canRoleAccessPath('TRAINING_ADMIN', '/users')).toBe(true);
    expect(canRoleAccessPath('TRAINING_MANAGER', '/users')).toBe(false);
    expect(canRoleAccessPath('TRAINING_MANAGER', '/dashboard')).toBe(true);
    expect(canRoleAccessPath('TRAINING_MANAGER', '/classes/12')).toBe(true);
    expect(canRoleAccessPath('STUDENT', '/users')).toBe(false);
    expect(canRoleAccessPath('STUDENT', '/student/enrollments')).toBe(true);
    expect(canRoleAccessPath('INSTRUCTOR', '/instructor/classes')).toBe(true);
    expect(canRoleAccessPath('INSTRUCTOR', '/student/classes')).toBe(false);

    expect(getRoleDisplay('TRAINING_MANAGER').readOnly).toBe(true);
    expect(getRoleDisplay('TRAINING_ADMIN').readOnly).toBe(false);
  });
});
