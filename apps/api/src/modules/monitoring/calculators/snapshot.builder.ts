import {
  type ActiveUser,
  type DiskUsage,
  type GpuUsage,
  type ServerMetricSnapshot,
  type ThresholdSettings,
  UserActivityState,
} from '@sms/shared-types';

import { type FilesystemUsage } from '../../../infrastructure/linux/parsers/df.parser';
import { type RawMetricsSnapshot } from '../../../infrastructure/linux/parsers/metrics-snapshot.parser';
import { type GpuReading } from '../../../infrastructure/linux/parsers/nvidia-smi.parser';
import { type CpuTimes } from '../../../infrastructure/linux/parsers/proc-stat.parser';

import { type ActivityThresholds, buildActiveUsers } from './active-users.builder';
import { computeCpuUsage } from './cpu-usage.calculator';
import {
  computeNetworkRate,
  type NetworkTotals,
  sumPhysicalInterfaces,
} from './network-rate.calculator';
import { computeProcessCpuCorePercent } from './process-cpu.calculator';
import { round1, toPercent, toUsageLevel } from './usage-level';

/** Mẫu của lần đọc trước — cần để tính các giá trị theo khoảng (CPU %, tốc độ mạng). */
export interface SamplingState {
  uptimeSeconds: number;
  cpuTimes: CpuTimes;
  network: NetworkTotals;
  cpuTicksByPid: ReadonlyMap<number, number>;
}

export interface SnapshotBuildInput {
  serverId: string;
  collectedAt: Date;
  raw: RawMetricsSnapshot;
  previous: SamplingState | undefined;
  thresholds: Omit<ThresholdSettings, 'monitorIntervalMs'>;
  activity: ActivityThresholds;
}

export type SnapshotBuildResult =
  /** Lần đọc đầu (hoặc server vừa reboot): chưa có mẫu trước để tính delta. */
  | { kind: 'warmup'; nextState: SamplingState }
  | {
      kind: 'ready';
      snapshot: ServerMetricSnapshot;
      activeUsers: ActiveUser[];
      nextState: SamplingState;
    };

function toDiskUsages(
  filesystems: FilesystemUsage[],
  thresholds: SnapshotBuildInput['thresholds'],
): DiskUsage[] {
  const seenSources = new Set<string>();
  const disks: DiskUsage[] = [];
  for (const fs of filesystems) {
    // Cùng thiết bị mount nhiều nơi (bind mount) → chỉ tính một lần.
    if (seenSources.has(fs.filesystem)) continue;
    seenSources.add(fs.filesystem);
    // Giống cột Use% của df: tính trên phần người dùng được phép dùng (bỏ reserved blocks).
    const usagePercent = round1(toPercent(fs.usedBytes, fs.usedBytes + fs.availableBytes));
    disks.push({
      mountPoint: fs.mountPoint,
      filesystem: fs.filesystem,
      fsType: fs.fsType,
      totalBytes: fs.totalBytes,
      usedBytes: fs.usedBytes,
      availableBytes: fs.availableBytes,
      usagePercent,
      level: toUsageLevel(usagePercent, thresholds.disk),
    });
  }
  return disks.sort((a, b) => a.mountPoint.localeCompare(b.mountPoint));
}

function toGpuUsages(gpus: GpuReading[], thresholds: SnapshotBuildInput['thresholds']): GpuUsage[] {
  return gpus.map((gpu) => {
    const memoryUsagePercent = round1(toPercent(gpu.memoryUsedBytes, gpu.memoryTotalBytes));
    return {
      ...gpu,
      memoryUsagePercent,
      level: toUsageLevel(memoryUsagePercent, thresholds.gpuMemory),
    };
  });
}

export function buildSnapshot(input: SnapshotBuildInput): SnapshotBuildResult {
  const { raw, previous, thresholds } = input;
  const network = sumPhysicalInterfaces(raw.interfaces);
  const nextState: SamplingState = {
    uptimeSeconds: raw.uptimeSeconds,
    cpuTimes: raw.cpuTimes,
    network,
    cpuTicksByPid: raw.cpuTicksByPid,
  };

  // /proc/uptime chính xác tới 0.01s — tốt hơn `date +%s` (1s) để chia khoảng thời gian.
  const elapsedSeconds = previous ? raw.uptimeSeconds - previous.uptimeSeconds : 0;
  const cpu = computeCpuUsage(previous?.cpuTimes, raw.cpuTimes);
  if (!previous || elapsedSeconds <= 0 || !cpu) return { kind: 'warmup', nextState };

  const activeUsers = buildActiveUsers({
    processes: raw.processes,
    cpuCorePercentByPid: computeProcessCpuCorePercent(
      previous.cpuTicksByPid,
      raw.cpuTicksByPid,
      elapsedSeconds,
      raw.clockTicksPerSecond,
    ),
    gpuProcesses: raw.gpuProcesses,
    sessions: raw.sessions,
    cpuCores: raw.cpuCores,
    utcOffset: raw.utcOffset,
    thresholds: input.activity,
  });

  const memoryUsed = raw.memory.totalBytes - raw.memory.availableBytes;
  const memoryPercent = round1(toPercent(memoryUsed, raw.memory.totalBytes));
  const cpuPercent = round1(cpu.usagePercent);
  const [load1, load5, load15] = raw.load;

  const snapshot: ServerMetricSnapshot = {
    serverId: input.serverId,
    collectedAt: input.collectedAt.toISOString(),
    uptimeSeconds: Math.round(raw.uptimeSeconds),
    cpu: {
      usagePercent: cpuPercent,
      freePercent: round1(100 - cpuPercent),
      iowaitPercent: round1(cpu.iowaitPercent),
      cores: raw.cpuCores,
      load1,
      load5,
      load15,
      level: toUsageLevel(cpuPercent, thresholds.cpu),
    },
    memory: {
      totalBytes: raw.memory.totalBytes,
      usedBytes: memoryUsed,
      availableBytes: raw.memory.availableBytes,
      usagePercent: memoryPercent,
      swapTotalBytes: raw.memory.swapTotalBytes,
      swapUsedBytes: raw.memory.swapTotalBytes - raw.memory.swapFreeBytes,
      level: toUsageLevel(memoryPercent, thresholds.memory),
    },
    disks: toDiskUsages(raw.filesystems, thresholds),
    network: computeNetworkRate(previous.network, network, elapsedSeconds),
    gpus: toGpuUsages(raw.gpus, thresholds),
    processCount: raw.processes.length,
    users: {
      online: activeUsers.filter((user) => user.sessions.length > 0).length,
      active: activeUsers.filter((user) => user.state !== UserActivityState.ONLINE_IDLE).length,
    },
  };
  return { kind: 'ready', snapshot, activeUsers, nextState };
}
