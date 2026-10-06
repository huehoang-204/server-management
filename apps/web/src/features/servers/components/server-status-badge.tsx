import { ServerStatus } from '@sms/shared-types';

import { cn } from '@/utils/cn';

const STATUS_DISPLAY: Record<ServerStatus, { label: string; dotClass: string }> = {
  [ServerStatus.ONLINE]: { label: 'Online', dotClass: 'bg-status-online' },
  [ServerStatus.DEGRADED]: { label: 'Suy giảm', dotClass: 'bg-severity-warning' },
  [ServerStatus.OFFLINE]: { label: 'Offline', dotClass: 'bg-severity-critical' },
  [ServerStatus.UNKNOWN]: { label: 'Chưa kiểm tra', dotClass: 'bg-muted-foreground' },
  [ServerStatus.MAINTENANCE]: { label: 'Bảo trì', dotClass: 'bg-severity-info' },
  [ServerStatus.DECOMMISSIONED]: { label: 'Ngừng sử dụng', dotClass: 'bg-border' },
};

export function ServerStatusBadge({
  status,
  className,
}: {
  status: ServerStatus;
  className?: string;
}) {
  const display = STATUS_DISPLAY[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm font-medium', className)}>
      <span className={cn('size-2 rounded-full', display.dotClass)} aria-hidden />
      {display.label}
    </span>
  );
}
