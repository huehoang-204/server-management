import { type DiskUsage } from '@sms/shared-types';

import { LevelIndicator } from '@/components/data-display/level-indicator';
import { UsageMeter } from '@/components/data-display/usage-meter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatBytes } from '@/utils/format-bytes';

/** Mỗi phân vùng một dòng: đã dùng / tổng, còn trống, % và mức cảnh báo. Đầy nhất lên đầu. */
export function DisksCard({ disks }: { disks: DiskUsage[] }) {
  const sorted = [...disks].sort((a, b) => b.usagePercent - a.usagePercent);
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle className="text-base">Ổ đĩa</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-4">
          {sorted.map((disk) => (
            <li key={disk.mountPoint} className="grid gap-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-mono font-medium">{disk.mountPoint}</span>
                  <LevelIndicator level={disk.level} />
                </span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {disk.usagePercent.toFixed(1)}%
                </span>
              </div>
              <UsageMeter
                percent={disk.usagePercent}
                level={disk.level}
                label={`Dung lượng ${disk.mountPoint}`}
              />
              <p className="text-xs text-muted-foreground">
                {formatBytes(disk.usedBytes)} / {formatBytes(disk.totalBytes)} · còn trống{' '}
                {formatBytes(disk.availableBytes)}
              </p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
