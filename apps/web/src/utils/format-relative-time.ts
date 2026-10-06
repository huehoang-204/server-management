const RELATIVE_FORMAT = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });
const DIVISIONS: ReadonlyArray<{ amount: number; unit: Intl.RelativeTimeFormatUnit }> = [
  { amount: 60, unit: 'second' },
  { amount: 60, unit: 'minute' },
  { amount: 24, unit: 'hour' },
  { amount: 30, unit: 'day' },
  { amount: 12, unit: 'month' },
  { amount: Number.POSITIVE_INFINITY, unit: 'year' },
];

/** "10 giây trước", "3 ngày trước". `now` truyền vào để component chủ động cập nhật. */
export function formatRelativeTime(
  isoString: string | null,
  now = Date.now(),
  fallback = '—',
): string {
  if (!isoString) return fallback;
  let duration = (new Date(isoString).getTime() - now) / 1000;
  for (const division of DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return RELATIVE_FORMAT.format(Math.round(duration), division.unit);
    }
    duration /= division.amount;
  }
  return fallback;
}

/** 2207046 giây → "25 ngày 13 giờ". */
export function formatDuration(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  if (days > 0) return `${days} ngày ${hours} giờ`;
  if (hours > 0) return `${hours} giờ ${minutes} phút`;
  return `${minutes} phút`;
}
