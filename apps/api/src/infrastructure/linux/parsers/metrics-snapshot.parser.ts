import { type FilesystemUsage, parseDf } from './df.parser';
import { type MemoryInfo, parseMeminfo } from './meminfo.parser';
import { type InterfaceCounters, parseNetDev } from './net-dev.parser';
import {
  type GpuProcessReading,
  type GpuReading,
  parseGpuProcesses,
  parseGpuReadings,
} from './nvidia-smi.parser';
import { toNonNegativeNumber } from './parse-number';
import { parseProcessCpuTicks } from './proc-pid-stat.parser';
import { type CpuTimes, parseCpuTimes } from './proc-stat.parser';
import { type ProcessEntry, parsePs } from './ps.parser';
import { splitSections } from './section-splitter';
import { type LoginSession, parseWho } from './who.parser';

/** Dữ liệu thô của một lần đọc — chưa có delta (CPU %, tốc độ mạng do tầng monitoring tính). */
export interface RawMetricsSnapshot {
  epochSeconds: number;
  /** "+0700" — để quy đổi giờ đăng nhập của `who`. */
  utcOffset: string;
  clockTicksPerSecond: number;
  cpuCores: number;
  cpuTimes: CpuTimes;
  load: [number, number, number];
  uptimeSeconds: number;
  memory: MemoryInfo;
  interfaces: InterfaceCounters[];
  filesystems: FilesystemUsage[];
  processes: ProcessEntry[];
  cpuTicksByPid: Map<number, number>;
  sessions: LoginSession[];
  gpus: GpuReading[];
  gpuProcesses: GpuProcessReading[];
}

export class MetricsParseError extends Error {}

function parseClock(
  section: string,
): Pick<RawMetricsSnapshot, 'epochSeconds' | 'utcOffset' | 'clockTicksPerSecond' | 'cpuCores'> {
  const [epoch, offset, ticks, cores] = section.split('\n').map((line) => line.trim());
  const epochSeconds = toNonNegativeNumber(epoch);
  const cpuCores = toNonNegativeNumber(cores);
  if (epochSeconds === null || !cpuCores || !offset || !/^[+-]\d{4}$/.test(offset)) {
    throw new MetricsParseError('Thiếu thông tin đồng hồ / số core');
  }
  return {
    epochSeconds,
    utcOffset: offset,
    clockTicksPerSecond: toNonNegativeNumber(ticks) || 100,
    cpuCores,
  };
}

function parseLoad(section: string): [number, number, number] {
  const [load1, load5, load15] = section
    .split(/\s+/)
    .map((value) => toNonNegativeNumber(value) ?? 0);
  return [load1 ?? 0, load5 ?? 0, load15 ?? 0];
}

/** Ngày hiện tại theo giờ địa phương của server (epoch + offset "+0700"). */
export function serverLocalDate(
  epochSeconds: number,
  utcOffset: string,
): { year: number; month: number; day: number } {
  const sign = utcOffset.startsWith('-') ? -1 : 1;
  const offsetMinutes = sign * (Number(utcOffset.slice(1, 3)) * 60 + Number(utcOffset.slice(3, 5)));
  const local = new Date((epochSeconds + offsetMinutes * 60) * 1000);
  return { year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate() };
}

/** Section bắt buộc thiếu → ném lỗi; section tuỳ chọn (GPU, who, df) thiếu → rỗng. */
export function parseMetricsSnapshot(stdout: string): RawMetricsSnapshot {
  const sections = splitSections(stdout);
  const section = (name: string) => sections.get(name) ?? '';

  const cpuTimes = parseCpuTimes(section('cpu'));
  const memory = parseMeminfo(section('meminfo'));
  if (!cpuTimes || !memory) throw new MetricsParseError('Thiếu số liệu CPU hoặc RAM');

  const clock = parseClock(section('clock'));
  return {
    ...clock,
    cpuTimes,
    load: parseLoad(section('loadavg')),
    uptimeSeconds: toNonNegativeNumber(section('uptime').split(/\s+/)[0]) ?? 0,
    memory,
    interfaces: parseNetDev(section('net-dev')),
    filesystems: parseDf(section('df')),
    processes: parsePs(section('ps')),
    cpuTicksByPid: parseProcessCpuTicks(section('pid-stat')),
    sessions: parseWho(section('who'), serverLocalDate(clock.epochSeconds, clock.utcOffset)),
    gpus: parseGpuReadings(section('gpu')),
    gpuProcesses: parseGpuProcesses(section('gpu-processes')),
  };
}
