import { parseOsRelease } from './os-release.parser';
import { splitSections } from './section-splitter';

export interface SystemInfoSnapshot {
  hostname: string | null;
  osName: string | null;
  osVersion: string | null;
  kernelVersion: string | null;
  cpuCores: number | null;
  totalMemoryBytes: number | null;
  uptimeSeconds: number | null;
}

const KIB = 1024;

function toPositiveNumber(value: string | undefined): number | null {
  if (value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function nonEmpty(value: string | undefined): string | null {
  return value && value.length > 0 ? value : null;
}

/** "MemTotal:  131592592 kB" → byte. */
function parseMemTotal(meminfo: string | undefined): number | null {
  const kib = /^MemTotal:\s+(\d+)\s+kB/m.exec(meminfo ?? '')?.[1];
  const value = toPositiveNumber(kib);
  return value === null ? null : value * KIB;
}

/** /proc/uptime: "2207046.31 87654321.00" → giây (số đầu). */
function parseUptime(uptime: string | undefined): number | null {
  return toPositiveNumber(uptime?.split(/\s+/)[0]);
}

export function parseSystemInfo(stdout: string): SystemInfoSnapshot {
  const sections = splitSections(stdout);
  const osRelease = parseOsRelease(sections.get('os-release') ?? '');
  const cpuCores = toPositiveNumber(sections.get('cpu'));
  return {
    hostname: nonEmpty(sections.get('hostname')),
    osName: osRelease.name,
    osVersion: osRelease.versionId ?? osRelease.prettyName,
    kernelVersion: nonEmpty(sections.get('kernel')),
    cpuCores: cpuCores === null ? null : Math.trunc(cpuCores),
    totalMemoryBytes: parseMemTotal(sections.get('meminfo')),
    uptimeSeconds: parseUptime(sections.get('uptime')),
  };
}
