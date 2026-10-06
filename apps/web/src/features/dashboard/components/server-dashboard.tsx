'use client';

import { type MetricRange, PermissionCode, type ServerSummary } from '@sms/shared-types';
import { useMemo } from 'react';

import { useHasPermissions } from '@/features/auth/hooks/use-permissions';
import {
  useActiveUsers,
  useLatestMetrics,
  useLivePoints,
  useMetricHistory,
} from '@/features/monitoring/hooks/use-monitoring-queries';
import { useServerSubscription } from '@/features/monitoring/hooks/use-server-subscription';
import { mergeHistoryWithLive } from '@/features/monitoring/live-points';
import { useNow } from '@/hooks/use-now';

import { ActiveUsersCard } from './active-users-card';
import { CapacityCard } from './capacity-card';
import { CpuTile } from './cpu-tile';
import { DisksCard } from './disks-card';
import { GpuTile } from './gpu-tile';
import { MemoryTile } from './memory-tile';
import { NetworkTile } from './network-tile';
import { ResourceHistoryCharts } from './resource-history-charts';
import { ServerOverviewCard } from './server-overview-card';
import { UserUsageRingsCard } from './user-usage-rings-card';
import { UsersTile } from './users-tile';

/** 5 phút gần nhất ở chu kỳ 5 giây cho sparkline. */
const SPARKLINE_POINTS = 60;

export function ServerDashboard({ server, range }: { server: ServerSummary; range: MetricRange }) {
  const canViewUsers = useHasPermissions(PermissionCode.USER_VIEW);
  useServerSubscription(server.id);
  const latest = useLatestMetrics(server.id).data ?? null;
  const livePoints = useLivePoints(server.id);
  const history = useMetricHistory(server.id, range);
  const activeUsers = useActiveUsers(server.id, canViewUsers).data;
  const now = useNow(5_000);

  // Khoảng 1 giờ: nối điểm realtime vào sau bucket cuối → biểu đồ chạy liên tục.
  const chartPoints = useMemo(() => {
    const historyPoints = history.data?.points ?? [];
    return range === '1h' ? mergeHistoryWithLive(historyPoints, livePoints) : historyPoints;
  }, [history.data, livePoints, range]);
  const recent = livePoints.slice(-SPARKLINE_POINTS);

  return (
    // min-w-0: phần tử grid mặc định không co nhỏ hơn nội dung → bảng rộng làm tràn trang trên mobile.
    <div className="grid gap-4 [&>*]:min-w-0">
      <ServerOverviewCard server={server} snapshot={latest} />
      {latest ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <CpuTile cpu={latest.cpu} trend={recent.map((point) => point.cpuPercent)} />
          <MemoryTile memory={latest.memory} trend={recent.map((point) => point.memoryPercent)} />
          <GpuTile gpus={latest.gpus} />
          <NetworkTile
            network={latest.network}
            trend={recent.map((point) => point.rxBytesPerSec)}
          />
          <UsersTile users={latest.users} />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
          Đang thu thập số liệu đầu tiên… (chu kỳ 5 giây; nếu kéo dài, kiểm tra kết nối ở trang
          Servers)
        </p>
      )}
      {latest && canViewUsers && activeUsers ? (
        <UserUsageRingsCard snapshot={latest} users={activeUsers.users} />
      ) : null}
      <ResourceHistoryCharts
        points={chartPoints}
        range={range}
        refreshing={history.isPlaceholderData}
        hasGpu={(latest?.gpus.length ?? 0) > 0}
      />
      {latest ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <DisksCard disks={latest.disks} />
          <CapacityCard snapshot={latest} />
        </div>
      ) : null}
      {canViewUsers ? <ActiveUsersCard users={activeUsers?.users ?? []} now={now} /> : null}
    </div>
  );
}
