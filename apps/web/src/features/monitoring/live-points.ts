import { type MetricHistoryPoint, type ServerMetricSnapshot } from '@sms/shared-types';

/** 1 giờ ở chu kỳ 5 giây. */
export const MAX_LIVE_POINTS = 720;

/** Snapshot realtime → một điểm cùng dạng với điểm lịch sử để vẽ nối tiếp. */
export function toLivePoint(snapshot: ServerMetricSnapshot): MetricHistoryPoint {
  const gpu = snapshot.gpus;
  const average = (values: number[]) =>
    values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    timestamp: snapshot.collectedAt,
    cpuPercent: snapshot.cpu.usagePercent,
    memoryPercent: snapshot.memory.usagePercent,
    load1: snapshot.cpu.load1,
    rxBytesPerSec: snapshot.network.rxBytesPerSec,
    txBytesPerSec: snapshot.network.txBytesPerSec,
    gpuUtilizationPercent: average(gpu.map((item) => item.utilizationPercent)),
    gpuMemoryPercent: average(gpu.map((item) => item.memoryUsagePercent)),
  };
}

export function appendLivePoint(
  points: MetricHistoryPoint[] | undefined,
  point: MetricHistoryPoint,
): MetricHistoryPoint[] {
  const next = [...(points ?? []), point];
  return next.length > MAX_LIVE_POINTS ? next.slice(next.length - MAX_LIVE_POINTS) : next;
}

/**
 * Lịch sử (bucket từ DB) + điểm realtime mới hơn bucket cuối → một chuỗi liên tục.
 * Chỉ ghép cho khoảng ngắn (1h); khoảng dài chỉ dùng lịch sử.
 */
export function mergeHistoryWithLive(
  history: MetricHistoryPoint[],
  live: MetricHistoryPoint[],
): MetricHistoryPoint[] {
  const lastHistory = history.at(-1)?.timestamp ?? '';
  return [...history, ...live.filter((point) => point.timestamp > lastHistory)];
}
