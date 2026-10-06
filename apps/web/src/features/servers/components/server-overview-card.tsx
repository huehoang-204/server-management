import { type ServerDetail } from '@sms/shared-types';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatBytes } from '@/utils/format-bytes';
import { formatDateTime } from '@/utils/format-date-time';
import { formatDuration, formatRelativeTime } from '@/utils/format-relative-time';

import { InfoList } from './info-list';

export function ServerOverviewCard({ server, now }: { server: ServerDetail; now: number }) {
  const { system } = server;
  const uptimeSeconds = system.bootedAt ? (now - new Date(system.bootedAt).getTime()) / 1000 : null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hệ thống</CardTitle>
      </CardHeader>
      <CardContent>
        <InfoList
          items={[
            {
              label: 'Hệ điều hành',
              value: system.osName ? `${system.osName} ${system.osVersion ?? ''}` : '—',
            },
            { label: 'Kernel', value: system.kernelVersion ?? '—' },
            { label: 'CPU', value: system.cpuCores ? `${system.cpuCores} cores` : '—' },
            { label: 'RAM', value: formatBytes(system.totalMemoryBytes) },
            {
              label: 'Uptime',
              value: uptimeSeconds && uptimeSeconds > 0 ? formatDuration(uptimeSeconds) : '—',
            },
            {
              label: 'Cập nhật lần cuối',
              value: server.lastSeenAt
                ? `${formatRelativeTime(server.lastSeenAt, now)} (${formatDateTime(server.lastSeenAt)})`
                : 'Chưa kết nối',
            },
            { label: 'Vị trí', value: server.location ?? '—' },
            { label: 'Mô tả', value: server.description ?? '—' },
          ]}
        />
      </CardContent>
    </Card>
  );
}
