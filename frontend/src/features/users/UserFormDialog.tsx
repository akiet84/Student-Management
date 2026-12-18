import * as React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { Role } from '@/types/auth';
import type { CreateUserInput, UpdateUserInput, UserAccount } from '@/types/user';
import {
  mapUserApiError,
  validateCreateUserForm,
  validateUpdateUserForm,
  type UserFormErrors,
  type UserFormField,
} from './user-form-validation';

export interface UserFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialUser: UserAccount | null;
  isSelfEdit: boolean;
  onClose: () => void;
  onCreate: (payload: CreateUserInput) => Promise<void>;
  onUpdate: (userId: number, payload: UpdateUserInput) => Promise<void>;
}

const ROLE_SELECT_OPTIONS: Array<{ value: Role; label: string }> = [
  { value: 'STUDENT', label: 'Học viên' },
  { value: 'INSTRUCTOR', label: 'Giảng viên' },
  { value: 'TRAINING_MANAGER', label: 'Quản lý đào tạo' },
  { value: 'TRAINING_ADMIN', label: 'Quản trị đào tạo' },
];

export function UserFormDialog(props: UserFormDialogProps) {
  const { open, mode, initialUser, onClose } = props;
  const [submitting, setSubmitting] = React.useState(false);
  const isEdit = mode === 'edit' && initialUser !== null;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      busy={submitting}
      title={isEdit ? 'Chỉnh sửa tài khoản' : 'Tạo tài khoản mới'}
      description={
        isEdit
          ? 'Cập nhật thông tin tài khoản. Tên đăng nhập và vai trò không thể thay đổi sau khi tạo.'
          : 'Tạo tài khoản người dùng mới. Hồ sơ Giảng viên hoặc Học viên sẽ được khởi tạo tự động.'
      }
    >
      {open ? (
        <UserFormBody
          key={`${mode}-${initialUser?.id ?? 'new'}`}
          {...props}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      ) : null}
    </ModalDialog>
  );
}

interface UserFormBodyProps extends UserFormDialogProps {
  submitting: boolean;
  setSubmitting: React.Dispatch<React.SetStateAction<boolean>>;
}

function UserFormBody({
  mode,
  initialUser,
  isSelfEdit,
  onClose,
  onCreate,
  onUpdate,
  submitting,
  setSubmitting,
}: UserFormBodyProps) {
  const isEdit = mode === 'edit' && initialUser !== null;

  const [fullName, setFullName] = React.useState(() => initialUser?.fullName ?? '');
  const [username, setUsername] = React.useState(() => initialUser?.username ?? '');
  const [email, setEmail] = React.useState(() => initialUser?.email ?? '');
  const [role, setRole] = React.useState<Role>(() => initialUser?.role ?? 'STUDENT');
  const [password, setPassword] = React.useState('');
  const [active, setActive] = React.useState(() => initialUser?.active ?? true);
  const [showPassword, setShowPassword] = React.useState(false);

  const [fieldErrors, setFieldErrors] = React.useState<UserFormErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  const fullNameRef = React.useRef<HTMLInputElement>(null);
  const usernameRef = React.useRef<HTMLInputElement>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  const fullNameId = React.useId();
  const usernameId = React.useId();
  const emailId = React.useId();
  const roleId = React.useId();
  const passwordId = React.useId();
  const activeId = React.useId();

  function runValidation(): UserFormErrors {
    return isEdit
      ? validateUpdateUserForm({ fullName, email, password, active })
      : validateCreateUserForm({ fullName, username, email, role, password, active });
  }

  function clearFieldError(field: UserFormField) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (formError) {
      setFormError(null);
    }
  }

  function handleBlurField(field: UserFormField) {
    const errors = runValidation();
    setFieldErrors((prev) => ({
      ...prev,
      [field]: errors[field],
    }));
  }

  function focusFirstErrorField(errors: UserFormErrors) {
    const orderedFields: Array<{
      field: UserFormField;
      ref: React.RefObject<HTMLInputElement | null>;
    }> = [
      { field: 'fullName', ref: fullNameRef },
      { field: 'username', ref: usernameRef },
      { field: 'email', ref: emailRef },
      { field: 'password', ref: passwordRef },
    ];

    for (const entry of orderedFields) {
      if (errors[entry.field] && entry.ref.current && !entry.ref.current.disabled) {
        entry.ref.current.focus();
        return;
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const validationErrors = runValidation();
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormError(null);
      focusFirstErrorField(validationErrors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    try {
      if (isEdit && initialUser) {
        const payload: UpdateUserInput = {
          email: email.trim(),
          fullName: fullName.trim(),
          active,
          ...(password.length > 0 ? { password } : {}),
        };
        await onUpdate(initialUser.id, payload);
      } else {
        await onCreate({
          fullName: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          role,
          password,
          active,
        });
      }
      onClose();
    } catch (err) {
      const mapped = mapUserApiError(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError ?? null);
      focusFirstErrorField(mapped.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {formError ? <Alert variant="destructive">{formError}</Alert> : null}

      <div className="space-y-1.5">
        <label htmlFor={fullNameId} className="block text-sm font-medium text-foreground">
          Họ và tên <span className="text-destructive">*</span>
        </label>
        <Input
          ref={fullNameRef}
          id={fullNameId}
          name="fullName"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearFieldError('fullName');
          }}
          onBlur={() => handleBlurField('fullName')}
          aria-invalid={Boolean(fieldErrors.fullName)}
          aria-describedby={fieldErrors.fullName ? `${fullNameId}-error` : undefined}
          placeholder="Ví dụ: Nguyễn Văn An"
          disabled={submitting}
        />
        {fieldErrors.fullName ? (
          <p id={`${fullNameId}-error`} className="text-xs text-destructive">
            {fieldErrors.fullName}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={usernameId} className="block text-sm font-medium text-foreground">
            Tên đăng nhập {!isEdit && <span className="text-destructive">*</span>}
          </label>
          <Input
            ref={usernameRef}
            id={usernameId}
            name="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              clearFieldError('username');
            }}
            onBlur={() => {
              if (!isEdit) handleBlurField('username');
            }}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            disabled={isEdit || submitting}
            readOnly={isEdit}
            aria-invalid={Boolean(fieldErrors.username)}
            aria-describedby={fieldErrors.username ? `${usernameId}-error` : undefined}
            placeholder="vd: gv_nguyenvana"
          />
          {fieldErrors.username ? (
            <p id={`${usernameId}-error`} className="text-xs text-destructive">
              {fieldErrors.username}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={roleId} className="block text-sm font-medium text-foreground">
            Vai trò {!isEdit && <span className="text-destructive">*</span>}
          </label>
          <select
            id={roleId}
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            disabled={isEdit || submitting}
            className="flex h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ROLE_SELECT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={emailId} className="block text-sm font-medium text-foreground">
          Email <span className="text-destructive">*</span>
        </label>
        <Input
          ref={emailRef}
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearFieldError('email');
          }}
          onBlur={() => handleBlurField('email')}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? `${emailId}-error` : undefined}
          placeholder="ten@training.local"
          disabled={submitting}
        />
        {fieldErrors.email ? (
          <p id={`${emailId}-error`} className="text-xs text-destructive">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label htmlFor={passwordId} className="block text-sm font-medium text-foreground">
          {isEdit ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu'}{' '}
          {!isEdit && <span className="text-destructive">*</span>}
        </label>
        <div className="relative">
          <Input
            ref={passwordRef}
            id={passwordId}
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError('password');
            }}
            onBlur={() => handleBlurField('password')}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? `${passwordId}-error` : undefined}
            placeholder={isEdit ? 'Nhập mật khẩu mới nếu muốn đặt lại' : 'Tối thiểu 8 ký tự'}
            className="pr-11"
            disabled={submitting}
          />
          <button
            type="button"
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {fieldErrors.password ? (
          <p id={`${passwordId}-error`} className="text-xs text-destructive">
            {fieldErrors.password}
          </p>
        ) : null}
      </div>

      <div className="rounded-lg border bg-muted/30 p-3">
        <label htmlFor={activeId} className="flex items-start gap-2.5 text-sm">
          <input
            id={activeId}
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            disabled={(isEdit && isSelfEdit) || submitting}
            className="mt-0.5 h-4 w-4 rounded border-input"
          />
          <span>
            <span className="font-medium text-foreground">
              {isEdit ? 'Đang hoạt động' : 'Kích hoạt tài khoản ngay'}
            </span>
            {isEdit && isSelfEdit ? (
              <span className="block text-xs text-muted-foreground">
                Không thể tự khóa tài khoản đang đăng nhập của chính mình.
              </span>
            ) : null}
          </span>
        </label>
      </div>

      <div className="flex justify-end gap-2.5 border-t pt-4">
        <Button type="button" variant="outline" disabled={submitting} onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting
            ? 'Đang lưu...'
            : isEdit
              ? 'Lưu thay đổi'
              : 'Lưu tài khoản'}
        </Button>
      </div>
    </form>
  );
}
