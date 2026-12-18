import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-client';
import {
  mapUserApiError,
  validateCreateUserForm,
  validateUpdateUserForm,
} from './user-form-validation';

describe('user-form-validation', () => {
  it('validates create user inputs including 72 UTF-8 byte password limit and username rules', () => {
    const password74Utf8Bytes = 'á'.repeat(37);
    const invalid = validateCreateUserForm({
      fullName: '   ',
      username: 'user@name',
      email: 'invalid-email',
      role: 'STUDENT',
      password: password74Utf8Bytes,
      active: true,
    });

    expect(invalid.fullName).toBeDefined();
    expect(invalid.username).toMatch(/3–50|chữ cái|@|khoảng trắng/i);
    expect(invalid.email).toBeDefined();
    expect(invalid.password).toMatch(/72 byte UTF-8/i);

    const shortPw = validateCreateUserForm({
      fullName: 'Nguyễn Văn A',
      username: 'student_01',
      email: 'sv01@training.local',
      role: 'STUDENT',
      password: '        ',
      active: true,
    });
    expect(shortPw.password).toBeDefined();

    const passwordExact72Utf8Bytes = 'á'.repeat(36);
    const valid = validateCreateUserForm({
      fullName: 'Nguyễn Văn A',
      username: 'student_01',
      email: 'sv01@training.local',
      role: 'STUDENT',
      password: passwordExact72Utf8Bytes,
      active: true,
    });
    expect(valid).toEqual({});
  });

  it('allows empty password when updating user but enforces policy when a new password is entered', () => {
    const withoutNewPassword = validateUpdateUserForm({
      fullName: 'Trần Thị B',
      email: 'ttb@training.local',
      password: '',
      active: true,
    });
    expect(withoutNewPassword).toEqual({});

    const whitespaceNewPassword = validateUpdateUserForm({
      fullName: 'Trần Thị B',
      email: 'ttb@training.local',
      password: '        ',
      active: true,
    });
    expect(whitespaceNewPassword.password).toBeDefined();

    const shortNewPassword = validateUpdateUserForm({
      fullName: 'Trần Thị B',
      email: 'ttb@training.local',
      password: '1234567',
      active: true,
    });
    expect(shortNewPassword.password).toBeDefined();
  });

  it('maps backend 409 CONFLICT and 400 VALIDATION_ERROR field details to Vietnamese messages', () => {
    const conflictMapped = mapUserApiError(
      new ApiError(409, 'CONFLICT', 'Username already exists', [
        { field: 'username', message: 'Username already exists' },
      ]),
    );
    expect(conflictMapped.fieldErrors.username).toMatch(/tên đăng nhập.*tồn tại/i);
    expect(conflictMapped.formError).toBeUndefined();

    const lastAdminMapped = mapUserApiError(
      new ApiError(409, 'CONFLICT', 'Cannot deactivate the last active Training Admin', [
        { field: 'active', message: 'Cannot deactivate the last active Training Admin' },
      ]),
    );
    expect(lastAdminMapped.formError).toMatch(/Quản trị đào tạo/i);

    const selfLockMapped = mapUserApiError(
      new ApiError(409, 'CONFLICT', 'Cannot deactivate your own account', [
        { field: 'active', message: 'Cannot deactivate your own account' },
      ]),
    );
    expect(selfLockMapped.formError).toMatch(/chính mình|đang đăng nhập/i);

    const genericValidation = mapUserApiError(
      new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed', [
        { field: 'email', message: 'Email must be valid' },
      ]),
    );
    expect(genericValidation.fieldErrors.email).toMatch(/email/i);
  });
});
