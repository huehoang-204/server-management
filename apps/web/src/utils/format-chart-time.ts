import { type MetricRange } from '@sms/shared-types';

const CLOCK = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });
const DAY_CLOCK = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});
const pad = (value: number) => String(value).padStart(2, '0');

/** Nhãn trục X: giờ:phút cho khoảng ngắn, thêm ngày cho khoảng 7 ngày. */
export function chartAxisTimeFormatter(range: MetricRange): (timestamp: string) => string {
  const format = range === '7d' ? DAY_CLOCK : CLOCK;
  return (timestamp) => format.format(new Date(timestamp));
}

/** "14:39:05 · 06/10" — giờ đầy đủ trước, ngày sau. */
export function formatTooltipTime(timestamp: string): string {
  const date = new Date(timestamp);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  return `${time} · ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}
