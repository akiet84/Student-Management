import { ApiError } from '@/lib/api-client';
import type { Role } from '@/types/auth';

export type UserFormField = 'fullName' | 'username' | 'email' | 'password' | 'role';

export type UserFormErrors = Partial<Record<UserFormField, string>>;

export interface CreateUserFormValues {
  fullName: string;
  username: string;
  email: string;
  role: Role;
  password: string;
  active: boolean;
}

export interface UpdateUserFormValues {
  fullName: string;
  email: string;
  password: string;
  active: boolean;
}

export interface MappedUserApiError {
  fieldErrors: UserFormErrors;
  formError?: string;
}

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,50}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UTF8_ENCODER = new TextEncoder();

export function validateCreateUserForm(values: CreateUserFormValues): UserFormErrors {
  const errors: UserFormErrors = {};

  validateCommonProfileFields(values.fullName, values.email, errors);

  const trimmedUsername = values.username.trim();
  if (!trimmedUsername) {
    errors.username = 'Vui lòng nhập tên đăng nhập.';
  } else if (!USERNAME_PATTERN.test(trimmedUsername)) {
    errors.username =
      'Tên đăng nhập dài 3–50 ký tự, chỉ gồm chữ cái, số, dấu ".", "_" hoặc "-" (không chứa @ hay khoảng trắng).';
  }

  const passwordError = validatePasswordValue(values.password, true);
  if (passwordError) {
    errors.password = passwordError;
  }

  return errors;
}

export function validateUpdateUserForm(values: UpdateUserFormValues): UserFormErrors {
  const errors: UserFormErrors = {};

  validateCommonProfileFields(values.fullName, values.email, errors);

  if (values.password.length > 0) {
    const passwordError = validatePasswordValue(values.password, false);
    if (passwordError) {
      errors.password = passwordError;
    }
  }

  return errors;
}

function validateCommonProfileFields(
  fullName: string,
  email: string,
  errors: UserFormErrors,
): void {
  const trimmedFullName = fullName.trim();
  if (!trimmedFullName) {
    errors.fullName = 'Vui lòng nhập họ và tên.';
  } else if (trimmedFullName.length > 150) {
    errors.fullName = 'Họ và tên không được vượt quá 150 ký tự.';
  }

  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = 'Vui lòng nhập email.';
  } else if (trimmedEmail.length > 255) {
    errors.email = 'Email không được vượt quá 255 ký tự.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Email không đúng định dạng.';
  }
}

function validatePasswordValue(password: string, required: boolean): string | undefined {
  if (!password || !password.trim()) {
    return required
      ? 'Vui lòng nhập mật khẩu (không chỉ gồm khoảng trắng).'
      : 'Mật khẩu mới không được chỉ gồm khoảng trắng.';
  }
  if (password.length < 8) {
    return 'Mật khẩu phải có ít nhất 8 ký tự.';
  }
  if (UTF8_ENCODER.encode(password).length > 72) {
    return 'Mật khẩu không được vượt quá 72 byte UTF-8.';
  }
  return undefined;
}

export function mapUserApiError(err: unknown): MappedUserApiError {
  if (!(err instanceof ApiError)) {
    return {
      fieldErrors: {},
      formError: 'Không thể lưu tài khoản. Vui lòng thử lại.',
    };
  }

  const fieldErrors: UserFormErrors = {};
  let formError: string | undefined;

  for (const detail of err.details) {
    const rawMsg = detail.message.toLowerCase();
    switch (detail.field) {
      case 'username':
        fieldErrors.username =
          err.code === 'CONFLICT'
            ? 'Tên đăng nhập này đã tồn tại trong hệ thống.'
            : 'Tên đăng nhập không hợp lệ.';
        break;
      case 'email':
        fieldErrors.email =
          err.code === 'CONFLICT'
            ? 'Email này đã được sử dụng cho tài khoản khác.'
            : 'Email không hợp lệ hoặc đã vượt quá độ dài cho phép.';
        break;
      case 'fullName':
        fieldErrors.fullName = 'Họ và tên không hợp lệ.';
        break;
      case 'password':
        fieldErrors.password =
          rawMsg.includes('72')
            ? 'Mật khẩu không được vượt quá 72 byte UTF-8.'
            : 'Mật khẩu phải từ 8 ký tự và không chỉ gồm khoảng trắng.';
        break;
      case 'role':
        fieldErrors.role = 'Vai trò tài khoản không hợp lệ.';
        break;
      case 'active':
        if (rawMsg.includes('own account')) {
          formError = 'Bạn không thể tự khóa tài khoản đang đăng nhập của chính mình.';
        } else if (rawMsg.includes('last active')) {
          formError = 'Không thể khóa Quản trị đào tạo đang hoạt động cuối cùng trong hệ thống.';
        } else {
          formError = err.message;
        }
        break;
      default:
        break;
    }
  }

  if (Object.keys(fieldErrors).length === 0 && !formError) {
    formError = err.message || 'Không thể lưu tài khoản. Vui lòng thử lại.';
  }

  return { fieldErrors, formError };
}
