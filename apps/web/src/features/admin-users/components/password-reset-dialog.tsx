'use client';

import { type UserSummary } from '@sms/shared-types';

import { ErrorAlert } from '@/components/feedback/error-alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { useIssuePasswordReset } from '../hooks/use-user-mutations';

import { PasswordLinkPanel } from './password-link-panel';

export function PasswordResetDialog({ user, onClose }: { user: UserSummary; onClose: () => void }) {
  const mutation = useIssuePasswordReset();

  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Đặt lại mật khẩu</DialogTitle>
          <DialogDescription>
            {user.fullName} ({user.username}). Link cũ chưa dùng (nếu có) sẽ bị vô hiệu.
          </DialogDescription>
        </DialogHeader>
        {mutation.error ? <ErrorAlert message={mutation.error.message} /> : null}
        {mutation.data ? <PasswordLinkPanel link={mutation.data} /> : null}
        <DialogFooter>
          {mutation.data ? (
            <Button onClick={onClose}>Xong</Button>
          ) : (
            <>
              <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
                Huỷ
              </Button>
              <Button onClick={() => mutation.mutate(user.id)} disabled={mutation.isPending}>
                {mutation.isPending ? 'Đang tạo…' : 'Tạo link'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
