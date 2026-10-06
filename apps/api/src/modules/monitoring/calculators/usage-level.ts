import { type LevelThreshold, type UsageLevel } from '@sms/shared-types';

export function toUsageLevel(percent: number, threshold: LevelThreshold): UsageLevel {
  if (percent >= threshold.critical) return 'CRITICAL';
  if (percent >= threshold.warning) return 'WARNING';
  return 'OK';
}

export function toPercent(part: number, total: number): number {
  return total > 0 ? Math.min(100, Math.max(0, (part / total) * 100)) : 0;
}

/** Làm tròn 1 chữ số thập phân cho payload realtime gọn. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
