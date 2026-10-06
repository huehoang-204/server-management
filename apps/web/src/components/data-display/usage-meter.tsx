import { type UsageLevel } from '@sms/shared-types';

import { cn } from '@/utils/cn';

/** Màu fill theo mức độ: bình thường = accent, cảnh báo/nghiêm trọng = màu status. */
const FILL_COLOR: Record<UsageLevel, string> = {
  OK: 'var(--chart-1)',
  WARNING: 'var(--severity-warning)',
  CRITICAL: 'var(--severity-critical)',
};

interface UsageMeterProps {
  percent: number;
  level: UsageLevel;
  label: string;
  className?: string;
}

/** Thanh tỉ lệ so với giới hạn. Track là bản nhạt của chính màu fill (đọc được trạng thái cả thanh). */
export function UsageMeter({ percent, level, label, className }: UsageMeterProps) {
  const clamped = Math.min(100, Math.max(0, percent));
  const color = FILL_COLOR[level];
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn('h-2 w-full overflow-hidden rounded-full', className)}
      style={{ backgroundColor: `color-mix(in oklab, ${color} 16%, transparent)` }}
    >
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}
