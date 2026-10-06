'use client';

import { type ActiveUser, type ServerMetricSnapshot } from '@sms/shared-types';
import { useState } from 'react';

import { type RingSegment, UsageRing } from '@/components/charts/usage-ring';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import {
  assignColorSlots,
  buildResourceBreakdown,
  type ColorAssignment,
  type ResourceBreakdown,
  type ResourceKind,
  selectHighlightedUsers,
  USER_SLOT_COLORS,
} from '../usage-breakdown';

function toRingSegments(breakdown: ResourceBreakdown): RingSegment[] {
  return breakdown.segments.map((segment) => ({ ...segment, labelled: segment.kind === 'user' }));
}

/** Legend dùng chung cho cả 3 vòng — một người một màu ở mọi vòng. */
function SharedLegend({ assignment }: { assignment: ColorAssignment }) {
  const users = Object.entries(assignment).sort(([, a], [, b]) => a - b);
  const keys = [
    ...users.map(([username, slot]) => ({
      key: username,
      label: /^\d+$/.test(username) ? `UID ${username}` : username,
      color: USER_SLOT_COLORS[slot] ?? USER_SLOT_COLORS[0],
    })),
    { key: '__others', label: 'Khác (user khác, hệ thống, bộ đệm)', color: 'var(--chart-axis)' },
    { key: '__free', label: 'Còn trống', color: 'var(--chart-grid)' },
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
      {keys.map((item) => (
        <li key={item.key} className="inline-flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-sm"
            style={{ backgroundColor: item.color }}
            aria-hidden
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

interface UserUsageRingsCardProps {
  snapshot: ServerMetricSnapshot;
  users: ActiveUser[];
}

/** "Ai đang dùng bao nhiêu": mỗi tài nguyên một vòng, chia theo người dùng nổi bật nhất. */
export function UserUsageRingsCard({ snapshot, users }: UserUsageRingsCardProps) {
  const highlighted = selectHighlightedUsers(users, snapshot);
  const [assignment, setAssignment] = useState<ColorAssignment>({});
  const nextAssignment = assignColorSlots(assignment, highlighted);
  // Điều chỉnh state theo dữ liệu mới ngay trong render (mẫu được React khuyến nghị) để màu
  // của mỗi người giữ nguyên giữa các lần cập nhật realtime.
  if (nextAssignment !== assignment) setAssignment(nextAssignment);

  const resources: ResourceKind[] =
    snapshot.gpus.length > 0 ? ['cpu', 'memory', 'gpuMemory'] : ['cpu', 'memory'];
  const breakdowns = resources.map((resource) =>
    buildResourceBreakdown(resource, snapshot, users, nextAssignment),
  );

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle className="text-base">Ai đang dùng server</CardTitle>
        <CardDescription>
          Giữa vòng: tổng server đang dùng. Mỗi phần màu: một người dùng (% trên toàn bộ tài
          nguyên). Rê chuột để xem giá trị cụ thể.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-2 md:grid-cols-3">
          {breakdowns.map((breakdown) => (
            <UsageRing
              key={breakdown.resource}
              title={breakdown.title}
              centerValue={`${breakdown.usedPercent.toFixed(1)}%`}
              centerCaption={`đã dùng / ${breakdown.capacityLabel}`}
              segments={toRingSegments(breakdown)}
            />
          ))}
        </div>
        <SharedLegend assignment={nextAssignment} />
      </CardContent>
    </Card>
  );
}
