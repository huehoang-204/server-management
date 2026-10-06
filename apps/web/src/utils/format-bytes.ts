const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const;
const STEP = 1024;

/** 137438953472 → "128 GB" (cơ số 1024, giống công cụ Linux như `free -h`). */
export function formatBytes(bytes: number | null, fractionDigits = 1): string {
  if (bytes === null || !Number.isFinite(bytes)) return '—';
  if (bytes < STEP) return `${bytes} B`;
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(STEP)), UNITS.length - 1);
  const value = bytes / STEP ** exponent;
  const rounded = fractionDigits === 0 ? Math.round(value) : value;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(fractionDigits)} ${UNITS[exponent]}`;
}

/** 1572864 → "1.5 MB/s". */
export function formatBytesPerSecond(bytesPerSecond: number): string {
  return `${formatBytes(Math.round(bytesPerSecond))}/s`;
}

/** Nhãn trục gọn: 27961 → "27 KB" (không thập phân, không "/s"). */
export function formatBytesCompact(bytes: number): string {
  return formatBytes(bytes, 0);
}
