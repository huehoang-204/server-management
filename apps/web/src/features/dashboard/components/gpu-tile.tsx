import { type GpuUsage } from '@sms/shared-types';
import { Gpu } from 'lucide-react';

import { LevelIndicator } from '@/components/data-display/level-indicator';
import { StatTile } from '@/components/data-display/stat-tile';
import { UsageMeter } from '@/components/data-display/usage-meter';
import { formatBytes } from '@/utils/format-bytes';

/** GPU đầu tiên (A30 có 1 GPU); nhiều GPU → hiển thị trung bình, chi tiết ở biểu đồ. */
export function GpuTile({ gpus }: { gpus: GpuUsage[] }) {
  const gpu = gpus[0];
  if (!gpu) {
    return <StatTile label="GPU" icon={Gpu} value="—" footer="Không phát hiện GPU NVIDIA" />;
  }
  const details = [
    gpu.temperatureCelsius === null ? null : `${gpu.temperatureCelsius}°C`,
    gpu.powerWatts === null ? null : `${gpu.powerWatts.toFixed(0)} W`,
  ].filter(Boolean);
  return (
    <StatTile
      label={gpus.length > 1 ? `GPU (${gpus.length})` : 'GPU'}
      icon={Gpu}
      value={gpu.utilizationPercent.toFixed(0)}
      unit="% tải"
      badge={<LevelIndicator level={gpu.level} />}
      visual={
        <div className="grid gap-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>VRAM {gpu.memoryUsagePercent.toFixed(1)}%</span>
            <span>
              {formatBytes(gpu.memoryUsedBytes)} / {formatBytes(gpu.memoryTotalBytes)}
            </span>
          </div>
          <UsageMeter percent={gpu.memoryUsagePercent} level={gpu.level} label="VRAM đang dùng" />
        </div>
      }
      footer={[gpu.name, ...details].join(' · ')}
    />
  );
}
