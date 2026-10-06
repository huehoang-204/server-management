import { type ActiveUser, type ActiveUserSession, UserActivityState } from '@sms/shared-types';

import { type GpuProcessReading } from '../../../infrastructure/linux/parsers/nvidia-smi.parser';
import { type ProcessEntry } from '../../../infrastructure/linux/parsers/ps.parser';
import { type LoginSession } from '../../../infrastructure/linux/parsers/who.parser';

import { round1 } from './usage-level';

/** UID của tài khoản người dùng thật trên Ubuntu (bỏ system user và nobody=65534). */
const FIRST_HUMAN_UID = 1000;
const NOBODY_UID = 65534;

export interface ActivityThresholds {
  /** % của một core. */
  activeCpuCorePercent: number;
  activeRssBytes: number;
}

export interface ActiveUsersInput {
  processes: ProcessEntry[];
  cpuCorePercentByPid: ReadonlyMap<number, number>;
  gpuProcesses: GpuProcessReading[];
  sessions: LoginSession[];
  cpuCores: number;
  utcOffset: string;
  thresholds: ActivityThresholds;
}

interface UserAccumulator {
  cpuCorePercent: number;
  rssBytes: number;
  gpuMemoryBytes: number;
  processCount: number;
  sessions: ActiveUserSession[];
}

/** "2026-10-02 15:31" giờ server + "+0700" → ISO UTC. */
export function toIsoLoginTime(localTime: string, utcOffset: string): string {
  const offset = `${utcOffset.slice(0, 3)}:${utcOffset.slice(3)}`;
  return new Date(`${localTime.replace(' ', 'T')}:00${offset}`).toISOString();
}

function isHumanUid(uid: number): boolean {
  return uid >= FIRST_HUMAN_UID && uid !== NOBODY_UID;
}

function accumulate(input: ActiveUsersInput): Map<string, UserAccumulator> {
  const byUser = new Map<string, UserAccumulator>();
  const entry = (user: string) => {
    let accumulator = byUser.get(user);
    if (!accumulator) {
      accumulator = {
        cpuCorePercent: 0,
        rssBytes: 0,
        gpuMemoryBytes: 0,
        processCount: 0,
        sessions: [],
      };
      byUser.set(user, accumulator);
    }
    return accumulator;
  };

  const userByPid = new Map<number, string>();
  for (const process of input.processes) {
    if (!isHumanUid(process.uid)) continue;
    userByPid.set(process.pid, process.user);
    const accumulator = entry(process.user);
    accumulator.cpuCorePercent += input.cpuCorePercentByPid.get(process.pid) ?? 0;
    accumulator.rssBytes += process.rssBytes;
    accumulator.processCount += 1;
  }
  for (const gpuProcess of input.gpuProcesses) {
    const user = userByPid.get(gpuProcess.pid);
    if (user) entry(user).gpuMemoryBytes += gpuProcess.memoryUsedBytes;
  }
  for (const session of input.sessions) {
    entry(session.user).sessions.push({
      tty: session.tty,
      remoteHost: session.remoteHost,
      loginAt: toIsoLoginTime(session.localLoginTime, input.utcOffset),
    });
  }
  return byUser;
}

/**
 * Phân biệt "đang online" (có phiên `who`) với "đang thực sự dùng tài nguyên" (có process
 * tốn CPU/RAM/GPU) — không dựa riêng vào `who`. User không phiên, không tốn tài nguyên → bỏ.
 */
export function buildActiveUsers(input: ActiveUsersInput): ActiveUser[] {
  const users: ActiveUser[] = [];
  for (const [username, usage] of accumulate(input)) {
    const usingResources =
      usage.cpuCorePercent >= input.thresholds.activeCpuCorePercent ||
      usage.gpuMemoryBytes > 0 ||
      usage.rssBytes >= input.thresholds.activeRssBytes;
    const hasSession = usage.sessions.length > 0;
    if (!hasSession && !usingResources) continue;

    const state = hasSession
      ? usage.cpuCorePercent >= input.thresholds.activeCpuCorePercent || usage.gpuMemoryBytes > 0
        ? UserActivityState.ONLINE_ACTIVE
        : UserActivityState.ONLINE_IDLE
      : UserActivityState.BACKGROUND_ONLY;

    users.push({
      linuxUsername: username,
      fullName: null,
      state,
      cpuPercent: round1(usage.cpuCorePercent / input.cpuCores),
      memoryRssBytes: usage.rssBytes,
      gpuMemoryBytes: usage.gpuMemoryBytes,
      processCount: usage.processCount,
      sessions: [...usage.sessions].sort((a, b) => a.loginAt.localeCompare(b.loginAt)),
    });
  }
  return users.sort((a, b) => b.cpuPercent - a.cpuPercent || b.memoryRssBytes - a.memoryRssBytes);
}
