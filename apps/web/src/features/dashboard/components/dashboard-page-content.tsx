'use client';

import { type MetricRange, PermissionCode } from '@sms/shared-types';
import Link from 'next/link';
import { useState } from 'react';

import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { FullPageLoader } from '@/components/feedback/full-page-loader';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useHasPermissions } from '@/features/auth/hooks/use-permissions';
import { useLatestMetrics } from '@/features/monitoring/hooks/use-monitoring-queries';
import { useServers } from '@/features/servers/hooks/use-servers';
import { useSelectedServerStore } from '@/stores/selected-server.store';

import { LiveStatus } from './live-status';
import { RangeSelector } from './range-selector';
import { ServerDashboard } from './server-dashboard';
import { ServerPicker } from './server-picker';

export function DashboardPageContent() {
  const serversQuery = useServers();
  const selectedId = useSelectedServerStore((state) => state.serverId);
  const selectServer = useSelectedServerStore((state) => state.selectServer);
  const canManage = useHasPermissions(PermissionCode.SERVER_MANAGE);
  const [range, setRange] = useState<MetricRange>('1h');

  const servers = serversQuery.data ?? [];
  const server = servers.find((item) => item.id === selectedId) ?? servers[0] ?? null;
  const latest = useLatestMetrics(server?.id ?? '').data ?? null;

  if (serversQuery.isPending) return <FullPageLoader />;
  if (serversQuery.isError) {
    return (
      <ErrorState
        message={serversQuery.error.message}
        onRetry={() => void serversQuery.refetch()}
      />
    );
  }
  if (!server) {
    return (
      <EmptyState
        title="Chưa có server để giám sát"
        description={
          canManage
            ? 'Thêm server ở trang Servers để bắt đầu.'
            : 'Bạn chưa được cấp quyền truy cập server nào.'
        }
        action={
          canManage ? (
            <Button asChild size="sm">
              <Link href={ROUTES.servers}>Đến trang Servers</Link>
            </Button>
          ) : null
        }
      />
    );
  }

  return (
    <>
      <PageHeader title="Dashboard" description="Giám sát tài nguyên theo thời gian thực" />
      {/* Bộ lọc: một hàng phía trên, áp dụng cho mọi số liệu bên dưới. */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {servers.length > 1 ? (
          <ServerPicker servers={servers} value={server.id} onChange={selectServer} />
        ) : null}
        <RangeSelector value={range} onChange={setRange} />
        <span className="ml-auto">
          <LiveStatus lastUpdate={latest?.collectedAt ?? null} />
        </span>
      </div>
      <ServerDashboard key={server.id} server={server} range={range} />
    </>
  );
}
