import { type CpuTimes } from '../../../infrastructure/linux/parsers/proc-stat.parser';

import { toPercent } from './usage-level';

export interface CpuUsage {
  usagePercent: number;
  iowaitPercent: number;
}

/**
 * CPU % = 1 − Δidle/Δtotal giữa hai lần đọc /proc/stat. Lần đầu (chưa có mẫu trước)
 * hoặc counter bị reset (reboot) → null, không đoán.
 */
export function computeCpuUsage(
  previous: CpuTimes | undefined,
  current: CpuTimes,
): CpuUsage | null {
  if (!previous) return null;
  const totalDelta = current.total - previous.total;
  const idleDelta = current.idle - previous.idle;
  if (totalDelta <= 0 || idleDelta < 0) return null;
  return {
    usagePercent: toPercent(totalDelta - idleDelta, totalDelta),
    iowaitPercent: toPercent(Math.max(0, current.iowait - previous.iowait), totalDelta),
  };
}
