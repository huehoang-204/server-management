const DATE_TIME_FORMAT = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** ISO string → "09:24 06/10/2026" theo múi giờ của trình duyệt. */
export function formatDateTime(isoString: string | null, fallback = '—'): string {
  return isoString ? DATE_TIME_FORMAT.format(new Date(isoString)) : fallback;
}
