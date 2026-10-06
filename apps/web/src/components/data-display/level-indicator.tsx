import { type UsageLevel } from '@sms/shared-types';
import { OctagonAlert, TriangleAlert } from 'lucide-react';

import { cn } from '@/utils/cn';

const LEVEL_DISPLAY = {
  WARNING: { label: 'Cảnh báo', icon: TriangleAlert, className: 'text-severity-warning' },
  CRITICAL: { label: 'Nghiêm trọng', icon: OctagonAlert, className: 'text-severity-critical' },
} as const;

/** Trạng thái luôn có icon + chữ (không chỉ dựa vào màu). OK → không hiển thị gì. */
export function LevelIndicator({ level, className }: { level: UsageLevel; className?: string }) {
  if (level === 'OK') return null;
  const { label, icon: Icon, className: colorClass } = LEVEL_DISPLAY[level];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium text-foreground',
        className,
      )}
    >
      <Icon className={cn('size-3.5', colorClass)} aria-hidden />
      {label}
    </span>
  );
}
