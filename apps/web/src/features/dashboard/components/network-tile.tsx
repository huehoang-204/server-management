import { type NetworkMetrics } from '@sms/shared-types';
import { ArrowDown, ArrowUp, Network } from 'lucide-react';

import { Sparkline } from '@/components/charts/sparkline';
import { StatTile } from '@/components/data-display/stat-tile';
import { formatBytesPerSecond } from '@/utils/format-bytes';

export function NetworkTile({ network, trend }: { network: NetworkMetrics; trend: number[] }) {
  return (
    <StatTile
      label="Mạng"
      icon={Network}
      value={
        <span className="inline-flex items-center gap-1">
          <ArrowDown className="size-5 text-muted-foreground" aria-label="Tải xuống" />
          {formatBytesPerSecond(network.rxBytesPerSec)}
        </span>
      }
      visual={<Sparkline values={trend} label="Xu hướng tải xuống 5 phút gần nhất" />}
      footer={
        <span className="inline-flex items-center gap-1">
          <ArrowUp className="size-3.5" aria-label="Tải lên" />
          {formatBytesPerSecond(network.txBytesPerSec)} tải lên
        </span>
      }
    />
  );
}
