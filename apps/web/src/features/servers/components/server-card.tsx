import { type ServerSummary } from '@sms/shared-types';
import Link from 'next/link';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { serverDetailRoute } from '@/config/routes';
import { formatBytes } from '@/utils/format-bytes';
import { formatRelativeTime } from '@/utils/format-relative-time';

import { ServerStatusBadge } from './server-status-badge';

export function ServerCard({ server, now }: { server: ServerSummary; now: number }) {
  const { system } = server;
  return (
    <Link
      href={serverDetailRoute(server.id)}
      className="block rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="h-full transition-colors hover:bg-accent/50">
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="truncate">{server.name}</CardTitle>
            <p className="truncate text-sm text-muted-foreground">
              {server.ipAddress ?? server.hostname} · {server.connectionType}
            </p>
          </div>
          <ServerStatusBadge status={server.status} />
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Hệ điều hành</dt>
            <dd className="truncate">
              {system.osName ? `${system.osName} ${system.osVersion ?? ''}` : '—'}
            </dd>
            <dt className="text-muted-foreground">CPU / RAM</dt>
            <dd>
              {system.cpuCores ?? '—'} cores · {formatBytes(system.totalMemoryBytes, 0)}
            </dd>
            <dt className="text-muted-foreground">Cập nhật</dt>
            <dd>{formatRelativeTime(server.lastSeenAt, now, 'Chưa kết nối')}</dd>
          </dl>
        </CardContent>
      </Card>
    </Link>
  );
}
