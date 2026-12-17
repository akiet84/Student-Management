import * as React from 'react';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getRoleDisplay } from '@/config/navigation';
import { ApiError } from '@/lib/api-client';
import type { Role } from '@/types/auth';
import { useAuth } from './AuthContext';

const DEV_DEMO_ACCOUNTS: readonly { role: Role; identifier: string }[] = [
  { role: 'TRAINING_ADMIN', identifier: 'admin' },
  { role: 'INSTRUCTOR', identifier: 'instructor' },
  { role: 'STUDENT', identifier: 'student' },
  { role: 'TRAINING_MANAGER', identifier: 'manager' },
];

export function LoginPage() {
  const { login } = useAuth();

  const [identifier, setIdentifier] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<{
    identifier?: string;
    password?: string;
  }>({});

  const identifierRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const nextErrors: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) {
      nextErrors.identifier = 'Vui lòng nhập tên đăng nhập hoặc email.';
    }
    if (!password) {
      nextErrors.password = 'Vui lòng nhập mật khẩu.';
    }

    if (nextErrors.identifier || nextErrors.password) {
      setFieldErrors(nextErrors);
      if (nextErrors.identifier) {
        identifierRef.current?.focus();
      } else {
        passwordRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await login({
        identifier: identifier.trim(),
        password,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Không thể đăng nhập. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount(demoIdentifier: string) {
    setIdentifier(demoIdentifier);
    setPassword('Demo@1234');
    setFieldErrors({});
    setErrorMessage(null);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Hệ thống Quản lý Đào tạo &amp; Lớp học
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Đăng nhập bằng tài khoản được Quản trị đào tạo cấp
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Đăng nhập</CardTitle>
            <CardDescription>
              Nhập tên đăng nhập hoặc email cùng mật khẩu của bạn để tiếp tục.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {errorMessage && (
                <Alert variant="destructive" aria-live="polite">
                  {errorMessage}
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="identifier">
                  Tên đăng nhập hoặc email <span aria-hidden="true">*</span>
                </Label>
                <Input
                  ref={identifierRef}
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="none"
                  enterKeyHint="next"
                  required
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.identifier)}
                  aria-describedby={fieldErrors.identifier ? 'identifier-error' : undefined}
                  placeholder="vd: admin hoặc admin@training.local"
                />
                {fieldErrors.identifier && (
                  <p id="identifier-error" className="text-xs font-medium text-destructive">
                    {fieldErrors.identifier}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">
                  Mật khẩu <span aria-hidden="true">*</span>
                </Label>
                <div className="relative">
                  <Input
                    ref={passwordRef}
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                    className="pr-11"
                    placeholder="Nhập mật khẩu"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="password-error" className="text-xs font-medium text-destructive">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </Button>
            </form>

            {import.meta.env.DEV && (
              <div className="mt-6 border-t pt-4">
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  Tài khoản demo (Môi trường phát triển — Mật khẩu: <code>Demo@1234</code>)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {DEV_DEMO_ACCOUNTS.map((acc) => (
                    <Button
                      key={acc.identifier}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fillDemoAccount(acc.identifier)}
                    >
                      {getRoleDisplay(acc.role).label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
