'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { type ChartSeries } from './chart-legend';
import { ChartTooltip } from './chart-tooltip';

interface TimeSeriesChartProps<TPoint extends { timestamp: string }> {
  data: TPoint[];
  series: ChartSeries[];
  formatValue: (value: number) => string;
  formatAxisValue?: (value: number) => string;
  formatTime: (timestamp: string) => string;
  formatTooltipTime: (timestamp: string) => string;
  /** Vd: [0, 100] cho phần trăm — một trục, cùng đơn vị cho mọi series. */
  yDomain?: [number, number];
  height?: number;
  ariaLabel: string;
}

const AXIS_TICK = { fill: 'var(--chart-axis)', fontSize: 11 };

/**
 * Biểu đồ đường theo thời gian: nét 2px, lưới ngang mảnh nét liền, một trục Y,
 * crosshair + tooltip liệt kê mọi series. Tắt animation vì dữ liệu cập nhật mỗi 5 giây.
 */
export function TimeSeriesChart<TPoint extends { timestamp: string }>({
  data,
  series,
  formatValue,
  formatAxisValue = formatValue,
  formatTime,
  formatTooltipTime,
  yDomain,
  height = 220,
  ariaLabel,
}: TimeSeriesChartProps<TPoint>) {
  return (
    <div style={{ height }} role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatTime}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: 'var(--chart-grid)' }}
            minTickGap={48}
          />
          <YAxis
            domain={yDomain ?? [0, 'auto']}
            tickFormatter={formatAxisValue}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip
            cursor={{ stroke: 'var(--chart-axis)', strokeWidth: 1 }}
            isAnimationActive={false}
            content={(props) => (
              <ChartTooltip
                active={props.active}
                label={props.label}
                payload={props.payload as never}
                series={series}
                formatLabel={formatTooltipTime}
                formatValue={formatValue}
              />
            )}
          />
          {series.map((item) => (
            <Line
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.label}
              stroke={item.color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={false}
              activeDot={{ r: 4, fill: item.color, stroke: 'var(--card)', strokeWidth: 2 }}
              isAnimationActive={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
