import { type ChartSeries } from './chart-legend';

interface TooltipEntry {
  dataKey?: string | number;
  value?: number | string | null;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: TooltipEntry[];
  series: ChartSeries[];
  formatLabel: (label: string) => string;
  formatValue: (value: number) => string;
}

/** Một tooltip cho mọi series tại thời điểm crosshair: giá trị đậm trước, tên series sau. */
export function ChartTooltip({
  active,
  label,
  payload,
  series,
  formatLabel,
  formatValue,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-md border bg-card px-3 py-2 text-xs shadow-md">
      <p className="mb-1 text-muted-foreground">{formatLabel(String(label))}</p>
      <ul className="grid gap-1">
        {series.map((item) => {
          const entry = payload.find((candidate) => candidate.dataKey === item.key);
          const value = typeof entry?.value === 'number' ? entry.value : null;
          return (
            <li key={item.key} className="flex items-center gap-2">
              <span
                className="h-0.5 w-3 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden
              />
              <span className="font-semibold tabular-nums text-foreground">
                {value === null ? '—' : formatValue(value)}
              </span>
              <span className="text-muted-foreground">{item.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
