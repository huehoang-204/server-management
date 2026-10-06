import { type ServerMetricSnapshot } from '@sms/shared-types';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatBytes } from '@/utils/format-bytes';

interface CapacityRow {
  label: string;
  availablePercent: number;
  detail: string;
}

function toRows(snapshot: ServerMetricSnapshot): CapacityRow[] {
  const diskTotal = snapshot.disks.reduce(
    (sum, disk) => sum + disk.usedBytes + disk.availableBytes,
    0,
  );
  const diskFree = snapshot.disks.reduce((sum, disk) => sum + disk.availableBytes, 0);
  const rows: CapacityRow[] = [
    {
      label: 'CPU',
      availablePercent: snapshot.cpu.freePercent,
      detail: `≈ ${((snapshot.cpu.freePercent / 100) * snapshot.cpu.cores).toFixed(1)} / ${snapshot.cpu.cores} cores rảnh`,
    },
    {
      label: 'RAM',
      availablePercent: 100 - snapshot.memory.usagePercent,
      detail: `${formatBytes(snapshot.memory.availableBytes)} khả dụng`,
    },
    {
      label: 'Ổ đĩa',
      availablePercent: diskTotal > 0 ? (diskFree / diskTotal) * 100 : 0,
      detail: `${formatBytes(diskFree)} trống (mọi phân vùng)`,
    },
  ];
  for (const gpu of snapshot.gpus) {
    rows.push({
      label: snapshot.gpus.length > 1 ? `VRAM GPU ${gpu.index}` : 'VRAM GPU',
      availablePercent: 100 - gpu.memoryUsagePercent,
      detail: `${formatBytes(gpu.memoryTotalBytes - gpu.memoryUsedBytes)} trống`,
    });
  }
  return rows;
}

/** "Server còn bao nhiêu" — phần CÒN TRỐNG, một màu (độ lớn), không dùng màu cảnh báo. */
export function CapacityCard({ snapshot }: { snapshot: ServerMetricSnapshot }) {
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle className="text-base">Tài nguyên còn trống</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-4">
          {toRows(snapshot).map((row) => (
            <li key={row.label} className="grid gap-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">{row.label}</span>
                <span className="font-semibold tabular-nums">
                  {row.availablePercent.toFixed(0)}%
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full"
                style={{ backgroundColor: 'color-mix(in oklab, var(--chart-3) 16%, transparent)' }}
                role="meter"
                aria-label={`${row.label} còn trống`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(row.availablePercent)}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-700 ease-out"
                  style={{
                    width: `${Math.max(0, Math.min(100, row.availablePercent))}%`,
                    backgroundColor: 'var(--chart-3)',
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground">{row.detail}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
