export interface ChartSeries {
  key: string;
  label: string;
  /** CSS color — thường là var(--chart-N). */
  color: string;
}

/** Legend dạng line-key (đúng loại mark của biểu đồ đường); chữ dùng màu text, không dùng màu series. */
export function ChartLegend({ series }: { series: ChartSeries[] }) {
  if (series.length < 2) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {series.map((item) => (
        <li key={item.key} className="inline-flex items-center gap-1.5">
          <span
            className="h-0.5 w-3 rounded-full"
            style={{ backgroundColor: item.color }}
            aria-hidden
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
