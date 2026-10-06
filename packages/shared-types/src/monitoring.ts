export type UsageLevel = 'OK' | 'WARNING' | 'CRITICAL';

export interface CpuMetrics {
  /** % tổng công suất máy (0–100). */
  usagePercent: number;
  freePercent: number;
  iowaitPercent: number;
  cores: number;
  load1: number;
  load5: number;
  load15: number;
  level: UsageLevel;
}

export interface MemoryMetrics {
  totalBytes: number;
  usedBytes: number;
  availableBytes: number;
  usagePercent: number;
  swapTotalBytes: number;
  swapUsedBytes: number;
  level: UsageLevel;
}

export interface DiskUsage {
  mountPoint: string;
  filesystem: string;
  fsType: string;
  totalBytes: number;
  usedBytes: number;
  availableBytes: number;
  usagePercent: number;
  level: UsageLevel;
}

export interface NetworkMetrics {
  rxBytesPerSec: number;
  txBytesPerSec: number;
}

export interface GpuUsage {
  index: number;
  name: string;
  utilizationPercent: number;
  memoryUsedBytes: number;
  memoryTotalBytes: number;
  memoryUsagePercent: number;
  temperatureCelsius: number | null;
  powerWatts: number | null;
  level: UsageLevel;
}

/** Số liệu một lần thu thập, đã chuẩn hoá. Backend tính `level` theo ngưỡng cấu hình. */
export interface ServerMetricSnapshot {
  serverId: string;
  collectedAt: string;
  uptimeSeconds: number;
  cpu: CpuMetrics;
  memory: MemoryMetrics;
  disks: DiskUsage[];
  network: NetworkMetrics;
  gpus: GpuUsage[];
  processCount: number;
  users: { online: number; active: number };
}

export const UserActivityState = {
  /** Có phiên đăng nhập nhưng gần như không dùng CPU. */
  ONLINE_IDLE: 'ONLINE_IDLE',
  /** Có phiên đăng nhập và đang dùng tài nguyên. */
  ONLINE_ACTIVE: 'ONLINE_ACTIVE',
  /** Không đăng nhập nhưng còn process chạy nền (nohup, tmux, job...). */
  BACKGROUND_ONLY: 'BACKGROUND_ONLY',
} as const;
export type UserActivityState = (typeof UserActivityState)[keyof typeof UserActivityState];

export interface ActiveUserSession {
  tty: string;
  remoteHost: string | null;
  loginAt: string;
}

export interface ActiveUser {
  linuxUsername: string;
  /** Có khi tài khoản Linux được map với user hệ thống (ServerAccess — Phase 8). */
  fullName: string | null;
  state: UserActivityState;
  /** % tổng công suất máy. */
  cpuPercent: number;
  memoryRssBytes: number;
  gpuMemoryBytes: number;
  processCount: number;
  /** Phiên đăng nhập sớm nhất còn mở. */
  sessions: ActiveUserSession[];
}

export interface ActiveUsersSnapshot {
  serverId: string;
  collectedAt: string;
  users: ActiveUser[];
}

export const METRIC_RANGES = ['1h', '6h', '24h', '7d'] as const;
export type MetricRange = (typeof METRIC_RANGES)[number];

export interface MetricHistoryPoint {
  /** Đầu bucket, ISO. */
  timestamp: string;
  cpuPercent: number;
  memoryPercent: number;
  load1: number;
  rxBytesPerSec: number;
  txBytesPerSec: number;
  gpuUtilizationPercent: number | null;
  gpuMemoryPercent: number | null;
}

export interface MetricHistory {
  serverId: string;
  range: MetricRange;
  bucketSeconds: number;
  points: MetricHistoryPoint[];
}

export interface LevelThreshold {
  warning: number;
  critical: number;
}

/** Ngưỡng cảnh báo (%) — đọc từ cấu hình backend, frontend không tự định nghĩa. */
export interface ThresholdSettings {
  cpu: LevelThreshold;
  memory: LevelThreshold;
  disk: LevelThreshold;
  gpuMemory: LevelThreshold;
  monitorIntervalMs: number;
}
