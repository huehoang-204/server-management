const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const;
const STEP = 1024;

/** 137438953472 → "128 GB" (cơ số 1024, giống công cụ Linux như `free -h`). */
export function formatBytes(bytes: number | null, fractionDigits = 1): string {
  if (bytes === null || !Number.isFinite(bytes)) return '—';
  if (bytes < STEP) return `${bytes} B`;
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(STEP)), UNITS.length - 1);
  const value = bytes / STEP ** exponent;
  return `${Number.isInteger(value) ? value : value.toFixed(fractionDigits)} ${UNITS[exponent]}`;
}
