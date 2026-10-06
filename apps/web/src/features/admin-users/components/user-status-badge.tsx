import { UserStatus } from '@sms/shared-types';

import { Badge } from '@/components/ui/badge';

const STATUS_DISPLAY: Record<
  UserStatus,
  { label: string; variant: 'default' | 'secondary' | 'outline' }
> = {
  [UserStatus.ACTIVE]: { label: 'Hoạt động', variant: 'default' },
  [UserStatus.DISABLED]: { label: 'Đã khoá', variant: 'secondary' },
  [UserStatus.ARCHIVED]: { label: 'Lưu trữ', variant: 'outline' },
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  [UserStatus.ACTIVE]: STATUS_DISPLAY.ACTIVE.label,
  [UserStatus.DISABLED]: STATUS_DISPLAY.DISABLED.label,
  [UserStatus.ARCHIVED]: STATUS_DISPLAY.ARCHIVED.label,
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const display = STATUS_DISPLAY[status];
  return <Badge variant={display.variant}>{display.label}</Badge>;
}
