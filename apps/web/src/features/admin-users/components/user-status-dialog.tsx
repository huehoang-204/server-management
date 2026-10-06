'use client';

import { type UserSummary } from '@sms/shared-types';

import { ConfirmDialog } from '@/components/feedback/confirm-dialog';

import { useChangeUserStatus } from '../hooks/use-user-mutations';
import { type UserStatusAction } from '../services/users.api';

const ACTION_COPY: Record<
  UserStatusAction,
  { title: string; description: string; confirmLabel: string; destructive: boolean }
> = {
  disable: {
    title: 'Khoá tài khoản?',
    description: 'User bị đăng xuất khỏi mọi thiết bị và không đăng nhập được cho tới khi mở khoá.',
    confirmLabel: 'Khoá',
    destructive: true,
  },
  enable: {
    title: 'Mở khoá tài khoản?',
    description: 'User đăng nhập lại được bằng mật khẩu hiện có.',
    confirmLabel: 'Mở khoá',
    destructive: false,
  },
  archive: {
    title: 'Lưu trữ tài khoản?',
    description:
      'Tài khoản bị khoá vĩnh viễn và không thể mở lại. Lịch sử thao tác vẫn được giữ nguyên.',
    confirmLabel: 'Lưu trữ',
    destructive: true,
  },
};

interface UserStatusDialogProps {
  user: UserSummary;
  action: UserStatusAction;
  onClose: () => void;
}

export function UserStatusDialog({ user, action, onClose }: UserStatusDialogProps) {
  const mutation = useChangeUserStatus();
  const copy = ACTION_COPY[action];

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={copy.title}
      description={
        <>
          <strong>
            {user.fullName} ({user.username})
          </strong>
          . {copy.description}
        </>
      }
      confirmLabel={copy.confirmLabel}
      destructive={copy.destructive}
      pending={mutation.isPending}
      errorMessage={mutation.error?.message}
      onConfirm={() => mutation.mutate({ userId: user.id, action }, { onSuccess: onClose })}
    />
  );
}
