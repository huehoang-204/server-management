import { type ReactNode } from 'react';

import { type ChartSeries, ChartLegend } from '@/components/charts/chart-legend';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/utils/cn';

interface HistoryChartCardProps {
  className?: string;
  title: string;
  description?: string;
  series: ChartSeries[];
  /** Đang tải lại (đổi khoảng thời gian) → giữ khung, mờ đi, không nhảy layout. */
  refreshing: boolean;
  empty: boolean;
  children: ReactNode;
}

export function HistoryChartCard({
  className,
  title,
  description,
  series,
  refreshing,
  empty,
  children,
}: HistoryChartCardProps) {
  return (
    <Card className={cn('gap-3', className)}>
      <CardHeader className="gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">{title}</CardTitle>
          <ChartLegend series={series} />
        </div>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </CardHeader>
      <CardContent className={cn('transition-opacity', refreshing && 'opacity-60')}>
        {empty ? (
          <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
            Chưa có dữ liệu cho khoảng thời gian này
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
