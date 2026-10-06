'use client';

import { Line, LineChart, ResponsiveContainer, YAxis } from 'recharts';

interface SparklineProps {
  values: number[];
  /** Cố định thang (vd: 0–100 cho %) để độ cao phản ánh giá trị thật, không phóng đại dao động nhỏ. */
  domain?: [number, number];
  label: string;
}

/** Xu hướng ngắn trong stat tile: nét màu nhạt, điểm cuối (hiện tại) màu accent. */
export function Sparkline({ values, domain, label }: SparklineProps) {
  if (values.length < 2) return <div className="h-10" aria-hidden />;
  const data = values.map((value, index) => ({ index, value }));
  const lastIndex = data.length - 1;
  return (
    <div className="h-10" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 6, bottom: 4, left: 6 }}>
          <YAxis hide domain={domain ?? ['auto', 'auto']} />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--chart-axis)"
            strokeWidth={1.5}
            isAnimationActive={false}
            dot={(props: { cx?: number; cy?: number; index?: number }) =>
              props.index === lastIndex ? (
                <circle
                  key="last"
                  cx={props.cx}
                  cy={props.cy}
                  r={3.5}
                  fill="var(--chart-1)"
                  stroke="var(--card)"
                  strokeWidth={2}
                />
              ) : (
                <g key={props.index} />
              )
            }
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
