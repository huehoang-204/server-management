import { toNonNegativeNumber } from './parse-number';

/** Tổng jiffies CPU tích luỹ từ lúc boot (dòng "cpu" của /proc/stat). */
export interface CpuTimes {
  total: number;
  idle: number;
  iowait: number;
}

/** "cpu  user nice system idle iowait irq softirq steal guest guest_nice" */
export function parseCpuTimes(line: string): CpuTimes | null {
  const [label, ...fields] = line.trim().split(/\s+/);
  if (label !== 'cpu' || fields.length < 5) return null;
  const values = fields.slice(0, 8).map((field) => toNonNegativeNumber(field) ?? 0);
  // guest/guest_nice đã nằm trong user/nice → chỉ cộng 8 cột đầu.
  const total = values.reduce((sum, value) => sum + value, 0);
  const idle = values[3] ?? 0;
  const iowait = values[4] ?? 0;
  return { total, idle: idle + iowait, iowait };
}
