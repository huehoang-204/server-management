import { type ServerMetricSnapshot } from '@sms/shared-types';
import { Cpu } from 'lucide-react';

import { Sparkline } from '@/components/charts/sparkline';
import { LevelIndicator } from '@/components/data-display/level-indicator';
import { StatTile } from '@/components/data-display/stat-tile';
import { UsageMeter } from '@/components/data-display/usage-meter';

export function CpuTile({ cpu, trend }: { cpu: ServerMetricSnapshot['cpu']; trend: number[] }) {
  return (
    <StatTile
      label="CPU"
      icon={Cpu}
      value={cpu.usagePercent.toFixed(1)}
      unit="%"
      badge={<LevelIndicator level={cpu.level} />}
      visual={
        <>
          <UsageMeter percent={cpu.usagePercent} level={cpu.level} label="CPU đang dùng" />
          <Sparkline values={trend} domain={[0, 100]} label="Xu hướng CPU 5 phút gần nhất" />
        </>
      }
      footer={`${cpu.cores} cores · load ${cpu.load1.toFixed(2)} / ${cpu.load5.toFixed(2)} / ${cpu.load15.toFixed(2)}`}
    />
  );
}
