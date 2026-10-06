import { toNonNegativeNumber } from './parse-number';

const MIB = 1024 * 1024;

export interface GpuReading {
  index: number;
  name: string;
  utilizationPercent: number;
  memoryUsedBytes: number;
  memoryTotalBytes: number;
  temperatureCelsius: number | null;
  powerWatts: number | null;
}

export interface GpuProcessReading {
  pid: number;
  memoryUsedBytes: number;
}

function csvFields(line: string): string[] {
  return line.split(',').map((field) => field.trim());
}

/** `nvidia-smi --query-gpu=index,name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw` (MiB). */
export function parseGpuReadings(content: string): GpuReading[] {
  const readings: GpuReading[] = [];
  for (const line of content.split('\n')) {
    const [index, name, utilization, memoryUsed, memoryTotal, temperature, power] = csvFields(line);
    const indexValue = toNonNegativeNumber(index);
    const totalMib = toNonNegativeNumber(memoryTotal);
    if (indexValue === null || !name || totalMib === null) continue;
    readings.push({
      index: indexValue,
      name,
      utilizationPercent: toNonNegativeNumber(utilization) ?? 0,
      memoryUsedBytes: (toNonNegativeNumber(memoryUsed) ?? 0) * MIB,
      memoryTotalBytes: totalMib * MIB,
      // "[N/A]" trên một số GPU → null.
      temperatureCelsius: toNonNegativeNumber(temperature),
      powerWatts: toNonNegativeNumber(power),
    });
  }
  return readings;
}

/** `nvidia-smi --query-compute-apps=pid,used_memory` (MiB). */
export function parseGpuProcesses(content: string): GpuProcessReading[] {
  const readings: GpuProcessReading[] = [];
  for (const line of content.split('\n')) {
    const [pid, memoryUsed] = csvFields(line);
    const pidValue = toNonNegativeNumber(pid);
    const memoryMib = toNonNegativeNumber(memoryUsed);
    if (pidValue === null || memoryMib === null) continue;
    readings.push({ pid: pidValue, memoryUsedBytes: memoryMib * MIB });
  }
  return readings;
}
