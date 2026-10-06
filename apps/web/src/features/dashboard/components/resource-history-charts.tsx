'use client';

import { type MetricHistoryPoint, type MetricRange } from '@sms/shared-types';

import { type ChartSeries } from '@/components/charts/chart-legend';
import { TimeSeriesChart } from '@/components/charts/time-series-chart';
import { formatBytesCompact, formatBytesPerSecond } from '@/utils/format-bytes';
import { chartAxisTimeFormatter, formatTooltipTime } from '@/utils/format-chart-time';

import { HistoryChartCard } from './history-chart-card';

const CPU_MEMORY_SERIES: ChartSeries[] = [
  { key: 'cpuPercent', label: 'CPU', color: 'var(--chart-1)' },
  { key: 'memoryPercent', label: 'RAM', color: 'var(--chart-2)' },
];
const GPU_SERIES: ChartSeries[] = [
  { key: 'gpuUtilizationPercent', label: 'GPU tải', color: 'var(--chart-3)' },
  { key: 'gpuMemoryPercent', label: 'VRAM', color: 'var(--chart-4)' },
];
const NETWORK_SERIES: ChartSeries[] = [
  { key: 'rxBytesPerSec', label: 'Tải xuống', color: 'var(--chart-1)' },
  { key: 'txBytesPerSec', label: 'Tải lên', color: 'var(--chart-2)' },
];

const formatPercent = (value: number) => `${value.toFixed(1)}%`;
const formatPercentAxis = (value: number) => `${value}%`;

interface ResourceHistoryChartsProps {
  points: MetricHistoryPoint[];
  range: MetricRange;
  refreshing: boolean;
  hasGpu: boolean;
}

/** Ba biểu đồ, mỗi biểu đồ một đơn vị (không dùng hai trục Y trên một biểu đồ). */
export function ResourceHistoryCharts({
  points,
  range,
  refreshing,
  hasGpu,
}: ResourceHistoryChartsProps) {
  const formatTime = chartAxisTimeFormatter(range);
  const common = { data: points, formatTime, formatTooltipTime };
  const empty = points.length < 2;

  return (
    <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
      <HistoryChartCard
        className="xl:col-span-2"
        title="CPU & RAM"
        description="% công suất toàn máy"
        series={CPU_MEMORY_SERIES}
        refreshing={refreshing}
        empty={empty}
      >
        <TimeSeriesChart
          {...common}
          series={CPU_MEMORY_SERIES}
          yDomain={[0, 100]}
          formatValue={formatPercent}
          formatAxisValue={formatPercentAxis}
          ariaLabel="Biểu đồ CPU và RAM theo thời gian"
        />
      </HistoryChartCard>
      {hasGpu ? (
        <HistoryChartCard
          title="GPU"
          description="Mức tải và VRAM đang dùng"
          series={GPU_SERIES}
          refreshing={refreshing}
          empty={empty}
        >
          <TimeSeriesChart
            {...common}
            series={GPU_SERIES}
            yDomain={[0, 100]}
            formatValue={formatPercent}
            formatAxisValue={formatPercentAxis}
            ariaLabel="Biểu đồ GPU theo thời gian"
          />
        </HistoryChartCard>
      ) : null}
      <HistoryChartCard
        className={hasGpu ? undefined : 'xl:col-span-2'}
        title="Mạng"
        description="Tổng các card mạng vật lý"
        series={NETWORK_SERIES}
        refreshing={refreshing}
        empty={empty}
      >
        <TimeSeriesChart
          {...common}
          series={NETWORK_SERIES}
          formatValue={formatBytesPerSecond}
          formatAxisValue={formatBytesCompact}
          ariaLabel="Biểu đồ băng thông mạng theo thời gian"
        />
      </HistoryChartCard>
    </div>
  );
}
