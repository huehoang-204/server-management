import { registerAs } from '@nestjs/config';

const number = (value: string | undefined, fallback: number) =>
  value === undefined || value === '' ? fallback : Number(value);

export const monitoringConfig = registerAs('monitoring', () => ({
  /** Chu kỳ thu thập + đẩy realtime. */
  intervalMs: number(process.env.SERVER_MONITOR_INTERVAL, 5_000),
  /** Chu kỳ ghi DB (thưa hơn realtime để bảng time-series không phình). */
  persistIntervalMs: number(process.env.METRIC_PERSIST_INTERVAL, 60_000),
  retentionDays: number(process.env.METRIC_RETENTION_DAYS, 30),
  /** Số lần thu thập lỗi liên tiếp trước khi chuyển OFFLINE (tránh nhấp nháy khi mạng chập chờn). */
  offlineAfterFailures: number(process.env.SERVER_OFFLINE_AFTER_FAILURES, 3),
  /** User được coi là đang dùng tài nguyên khi tổng CPU ≥ ngưỡng này (% của MỘT core). */
  userActiveCpuCorePercent: number(process.env.USER_ACTIVE_CPU_PERCENT, 10),
  /** Hoặc process chạy nền chiếm RAM ≥ ngưỡng này. */
  userActiveRssBytes: number(process.env.USER_ACTIVE_RSS_MB, 256) * 1024 * 1024,
  /** Tắt hẳn scheduler (vd: khi chạy test hoặc nhiều instance API). */
  enabled: process.env.MONITORING_ENABLED !== 'false',
}));
