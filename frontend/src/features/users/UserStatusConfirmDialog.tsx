import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/dialog';
import type { UserAccount } from '@/types/user';

export interface UserStatusConfirmDialogProps {
  user: UserAccount | null;
  busy: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function UserStatusConfirmDialog({
  user,
  busy,
  errorMessage,
  onClose,
  onConfirm,
}: UserStatusConfirmDialogProps) {
  const isLocking = Boolean(user?.active);

  return (
    <ModalDialog
      open={user !== null}
      onClose={onClose}
      busy={busy}
      title={isLocking ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa tài khoản'}
      className="max-w-md"
    >
      {user ? (
        <div className="space-y-4">
          {errorMessage ? <Alert variant="destructive">{errorMessage}</Alert> : null}

          <p className="text-sm text-foreground">
            Bạn có chắc chắn muốn {isLocking ? 'khóa' : 'mở khóa'} tài khoản{' '}
            <strong>{user.fullName}</strong> (<code>@{user.username}</code>)?
          </p>

          {isLocking ? (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              Phiên đăng nhập hiện tại của tài khoản này sẽ bị chấm dứt ngay lập tức và người dùng
              sẽ không thể đăng nhập cho đến khi được mở khóa lại.
            </p>
          ) : null}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              autoFocus
              disabled={busy}
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant={isLocking ? 'destructive' : 'default'}
              disabled={busy}
              onClick={() => {
                void onConfirm();
              }}
            >
              {busy
                ? 'Đang xử lý...'
                : isLocking
                  ? 'Khóa tài khoản'
                  : 'Mở khóa tài khoản'}
            </Button>
          </div>
        </div>
      ) : null}
    </ModalDialog>
  );
}
