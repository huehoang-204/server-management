import { type ServerMetricSnapshot } from '@sms/shared-types';
import { MemoryStick } from 'lucide-react';

import { Sparkline } from '@/components/charts/sparkline';
import { LevelIndicator } from '@/components/data-display/level-indicator';
import { StatTile } from '@/components/data-display/stat-tile';
import { UsageMeter } from '@/components/data-display/usage-meter';
import { formatBytes } from '@/utils/format-bytes';

export function MemoryTile({
  memory,
  trend,
}: {
  memory: ServerMetricSnapshot['memory'];
  trend: number[];
}) {
  return (
    <StatTile
      label="RAM"
      icon={MemoryStick}
      value={memory.usagePercent.toFixed(1)}
      unit="%"
      badge={<LevelIndicator level={memory.level} />}
      visual={
        <>
          <UsageMeter percent={memory.usagePercent} level={memory.level} label="RAM đang dùng" />
          <Sparkline values={trend} domain={[0, 100]} label="Xu hướng RAM 5 phút gần nhất" />
        </>
      }
      footer={`${formatBytes(memory.usedBytes)} / ${formatBytes(memory.totalBytes)} · còn ${formatBytes(memory.availableBytes)}`}
    />
  );
}
