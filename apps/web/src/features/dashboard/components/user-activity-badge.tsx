import { UserActivityState } from '@sms/shared-types';

import { Badge } from '@/components/ui/badge';

const STATE_DISPLAY: Record<
  UserActivityState,
  { label: string; variant: 'default' | 'secondary' | 'outline' }
> = {
  [UserActivityState.ONLINE_ACTIVE]: { label: 'Đang dùng', variant: 'default' },
  [UserActivityState.ONLINE_IDLE]: { label: 'Online, rảnh', variant: 'secondary' },
  [UserActivityState.BACKGROUND_ONLY]: { label: 'Chạy nền', variant: 'outline' },
};

export function UserActivityBadge({ state }: { state: UserActivityState }) {
  const display = STATE_DISPLAY[state];
  return <Badge variant={display.variant}>{display.label}</Badge>;
}
