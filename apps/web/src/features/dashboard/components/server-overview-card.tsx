import { type ServerMetricSnapshot, type ServerSummary } from '@sms/shared-types';
import { Server } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { ServerStatusBadge } from '@/features/servers/components/server-status-badge';
import { formatDuration } from '@/utils/format-relative-time';

interface ServerOverviewCardProps {
  server: ServerSummary;
  snapshot: ServerMetricSnapshot | null;
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-medium">{value}</dd>
    </div>
  );
}

export function ServerOverviewCard({ server, snapshot }: ServerOverviewCardProps) {
  const { system } = server;
  return (
    <Card className="py-0">
      <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3 lg:w-64">
          <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
            <Server className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{server.name}</p>
            <ServerStatusBadge status={server.status} />
          </div>
        </div>
        <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
          <Fact label="Địa chỉ" value={server.ipAddress ?? server.hostname} />
          <Fact
            label="Hệ điều hành"
            value={system.osName ? `${system.osName} ${system.osVersion ?? ''}` : '—'}
          />
          <Fact label="Kernel" value={system.kernelVersion ?? '—'} />
          <Fact label="Uptime" value={snapshot ? formatDuration(snapshot.uptimeSeconds) : '—'} />
          <Fact
            label="Process"
            value={snapshot ? snapshot.processCount.toLocaleString('vi-VN') : '—'}
          />
        </dl>
      </CardContent>
    </Card>
  );
}
