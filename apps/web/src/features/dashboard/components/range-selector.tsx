'use client';

import { METRIC_RANGES, type MetricRange } from '@sms/shared-types';

import { cn } from '@/utils/cn';

const RANGE_LABELS: Record<MetricRange, string> = {
  '1h': '1 giờ',
  '6h': '6 giờ',
  '24h': '24 giờ',
  '7d': '7 ngày',
};

export function RangeSelector({
  value,
  onChange,
}: {
  value: MetricRange;
  onChange: (range: MetricRange) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Khoảng thời gian"
      className="inline-flex rounded-md border bg-card p-0.5"
    >
      {METRIC_RANGES.map((range) => (
        <button
          key={range}
          type="button"
          role="radio"
          aria-checked={value === range}
          onClick={() => onChange(range)}
          className={cn(
            'rounded px-3 py-1 text-sm transition-colors',
            value === range
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent',
          )}
        >
          {RANGE_LABELS[range]}
        </button>
      ))}
    </div>
  );
}
