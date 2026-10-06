'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

export interface RingSegment {
  key: string;
  label: string;
  percent: number;
  detail: string;
  color: string;
  /** Chỉ phần này mới được gắn nhãn trực tiếp trên vòng (vd: người dùng, không gắn "Còn trống"). */
  labelled: boolean;
}

interface UsageRingProps {
  title: string;
  centerValue: string;
  centerCaption: string;
  segments: RingSegment[];
  /** Phần nhỏ hơn ngưỡng này không gắn nhãn trên vòng (tránh chồng chữ) — vẫn có trong legend/tooltip. */
  minLabelPercent?: number;
}

const RADIAN = Math.PI / 180;
const OUTER_RADIUS = 78;
const LABEL_OFFSET = 16;

interface SliceLabelProps {
  cx?: number;
  cy?: number;
  midAngle?: number;
  outerRadius?: number;
  payload?: RingSegment;
}

function SegmentTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: RingSegment }>;
}) {
  const segment = payload?.[0]?.payload;
  if (!active || !segment) return null;
  return (
    <div className="rounded-md border bg-card px-3 py-2 text-xs shadow-md">
      <div className="flex items-center gap-2">
        <span
          className="size-2 rounded-full"
          style={{ backgroundColor: segment.color }}
          aria-hidden
        />
        <span className="font-semibold tabular-nums text-foreground">
          {segment.percent.toFixed(1)}%
        </span>
        <span className="text-muted-foreground">{segment.label}</span>
      </div>
      <p className="mt-0.5 text-muted-foreground">{segment.detail}</p>
    </div>
  );
}

/**
 * Vòng tỉ lệ một tài nguyên: mỗi phần là một người (hoặc "Khác" / "Còn trống"), tổng đã dùng
 * ở giữa. Phần đủ lớn có nhãn "tên · %" ngay trên vòng; chữ dùng màu text, không dùng màu series.
 */
export function UsageRing({
  title,
  centerValue,
  centerCaption,
  segments,
  minLabelPercent = 4,
}: UsageRingProps) {
  const renderLabel = ({
    cx = 0,
    cy = 0,
    midAngle = 0,
    outerRadius = OUTER_RADIUS,
    payload,
  }: SliceLabelProps) => {
    if (!payload?.labelled || payload.percent < minLabelPercent) return null;
    const radius = outerRadius + LABEL_OFFSET;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text
        x={x}
        y={y}
        textAnchor={x >= cx ? 'start' : 'end'}
        dominantBaseline="central"
        className="fill-foreground text-[11px]"
      >
        <tspan className="font-semibold">{payload.percent.toFixed(1)}%</tspan>
        <tspan className="fill-muted-foreground"> {payload.label}</tspan>
      </text>
    );
  };

  return (
    <figure className="grid gap-1">
      <figcaption className="text-center text-sm font-medium">{title}</figcaption>
      <div className="relative h-60" role="img" aria-label={`${title}: ${centerValue} đã dùng`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={segments}
              dataKey="percent"
              nameKey="label"
              innerRadius={60}
              outerRadius={OUTER_RADIUS}
              startAngle={90}
              endAngle={-270}
              stroke="var(--card)"
              strokeWidth={2}
              isAnimationActive={false}
              label={renderLabel}
              labelLine={false}
            >
              {segments.map((segment) => (
                <Cell key={segment.key} fill={segment.color} />
              ))}
            </Pie>
            <Tooltip content={<SegmentTooltip />} isAnimationActive={false} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold">{centerValue}</span>
          <span className="text-xs text-muted-foreground">{centerCaption}</span>
        </div>
      </div>
    </figure>
  );
}
