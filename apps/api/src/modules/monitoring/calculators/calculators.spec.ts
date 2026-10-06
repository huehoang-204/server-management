import { readFileSync } from 'node:fs';
import path from 'node:path';

import { UserActivityState } from '@sms/shared-types';

import { parseMetricsSnapshot } from '../../../infrastructure/linux/parsers/metrics-snapshot.parser';

import { buildActiveUsers, toIsoLoginTime } from './active-users.builder';
import { computeCpuUsage } from './cpu-usage.calculator';
import { computeNetworkRate } from './network-rate.calculator';
import { computeProcessCpuCorePercent } from './process-cpu.calculator';
import { buildSnapshot } from './snapshot.builder';
import { toUsageLevel } from './usage-level';

const THRESHOLDS = {
  cpu: { warning: 80, critical: 90 },
  memory: { warning: 80, critical: 90 },
  disk: { warning: 80, critical: 90 },
  gpuMemory: { warning: 85, critical: 95 },
};
const ACTIVITY = { activeCpuCorePercent: 10, activeRssBytes: 256 * 1024 ** 2 };

describe('computeCpuUsage', () => {
  it('tính từ delta giữa hai mẫu', () => {
    const usage = computeCpuUsage(
      { total: 1000, idle: 800, iowait: 10 },
      { total: 2000, idle: 1550, iowait: 60 },
    );
    expect(usage).toEqual({ usagePercent: 25, iowaitPercent: 5 });
  });

  it('không có mẫu trước hoặc counter reset → null', () => {
    expect(computeCpuUsage(undefined, { total: 1, idle: 1, iowait: 0 })).toBeNull();
    expect(
      computeCpuUsage({ total: 5000, idle: 4000, iowait: 0 }, { total: 100, idle: 90, iowait: 0 }),
    ).toBeNull();
  });
});

describe('computeNetworkRate', () => {
  it('byte/giây và không âm khi counter reset', () => {
    expect(
      computeNetworkRate({ rxBytes: 1000, txBytes: 500 }, { rxBytes: 6000, txBytes: 400 }, 5),
    ).toEqual({
      rxBytesPerSec: 1000,
      txBytesPerSec: 0,
    });
  });
});

describe('computeProcessCpuCorePercent', () => {
  it('% của một core từ tick; process mới bị bỏ qua', () => {
    const result = computeProcessCpuCorePercent(
      new Map([[1, 100]]),
      new Map([
        [1, 600],
        [2, 50],
      ]),
      5,
      100,
    );
    expect(result.get(1)).toBe(100);
    expect(result.has(2)).toBe(false);
  });
});

describe('toUsageLevel', () => {
  it.each([
    [79.9, 'OK'],
    [80, 'WARNING'],
    [90, 'CRITICAL'],
  ] as const)('%d%% → %s', (percent, level) => {
    expect(toUsageLevel(percent, { warning: 80, critical: 90 })).toBe(level);
  });
});

describe('buildActiveUsers', () => {
  const base = {
    cpuCores: 40,
    utcOffset: '+0700',
    thresholds: ACTIVITY,
    gpuProcesses: [],
  };
  const process = (pid: number, uid: number, user: string, rssMb = 10) => ({
    pid,
    uid,
    user,
    rssBytes: rssMb * 1024 ** 2,
    command: 'python',
  });

  it('phân biệt online-active, online-idle, chạy nền; bỏ system user và user không hoạt động', () => {
    const users = buildActiveUsers({
      ...base,
      processes: [
        process(10, 1001, 'alice'),
        process(11, 1001, 'alice'),
        process(20, 1002, 'bob'),
        process(30, 1003, 'carol', 4096),
        process(40, 1004, 'dave'),
        process(50, 0, 'root'),
      ],
      cpuCorePercentByPid: new Map([
        [10, 150],
        [11, 50],
        [20, 1],
        [50, 900],
      ]),
      sessions: [
        { user: 'alice', tty: 'pts/1', localLoginTime: '2026-10-06 08:00', remoteHost: '10.0.0.5' },
        { user: 'bob', tty: 'pts/2', localLoginTime: '2026-10-06 09:00', remoteHost: null },
      ],
    });

    expect(users.map((user) => [user.linuxUsername, user.state])).toEqual([
      ['alice', UserActivityState.ONLINE_ACTIVE],
      ['carol', UserActivityState.BACKGROUND_ONLY],
      ['bob', UserActivityState.ONLINE_IDLE],
    ]);
    // alice: 200% một core / 40 core = 5% công suất máy.
    expect(users[0]).toEqual(expect.objectContaining({ cpuPercent: 5, processCount: 2 }));
    expect(users[0]?.sessions[0]?.loginAt).toBe('2026-10-06T01:00:00.000Z');
  });

  it('process dùng GPU → user được tính là đang dùng tài nguyên', () => {
    const users = buildActiveUsers({
      ...base,
      processes: [process(70, 1005, 'erin')],
      cpuCorePercentByPid: new Map(),
      gpuProcesses: [{ pid: 70, memoryUsedBytes: 864 * 1024 ** 2 }],
      sessions: [],
    });
    expect(users[0]).toEqual(
      expect.objectContaining({
        state: UserActivityState.BACKGROUND_ONLY,
        gpuMemoryBytes: 864 * 1024 ** 2,
      }),
    );
  });

  it('toIsoLoginTime áp offset âm', () => {
    expect(toIsoLoginTime('2026-10-06 08:00', '-0500')).toBe('2026-10-06T13:00:00.000Z');
  });
});

describe('buildSnapshot (fixture A30)', () => {
  const raw = parseMetricsSnapshot(
    readFileSync(
      path.join(
        __dirname,
        '../../../infrastructure/linux/parsers/__fixtures__/metrics-snapshot.a30.txt',
      ),
      'utf8',
    ),
  );
  const input = {
    serverId: 's1',
    collectedAt: new Date('2026-10-06T03:00:00Z'),
    raw,
    thresholds: THRESHOLDS,
    activity: ACTIVITY,
  };

  it('lần đầu → warmup, không phát số liệu', () => {
    expect(buildSnapshot({ ...input, previous: undefined }).kind).toBe('warmup');
  });

  it('có mẫu trước → snapshot đầy đủ với level theo ngưỡng', () => {
    const first = buildSnapshot({ ...input, previous: undefined });
    const previous = {
      ...first.nextState,
      uptimeSeconds: raw.uptimeSeconds - 5,
      cpuTimes: {
        ...raw.cpuTimes,
        total: raw.cpuTimes.total - 4000,
        idle: raw.cpuTimes.idle - 3000,
      },
    };
    const result = buildSnapshot({ ...input, previous });
    if (result.kind !== 'ready') throw new Error('expected ready');

    expect(result.snapshot.cpu).toEqual(
      expect.objectContaining({ usagePercent: 25, cores: 40, level: 'OK' }),
    );
    expect(result.snapshot.memory.usagePercent).toBeGreaterThan(0);
    expect(result.snapshot.gpus[0]).toEqual(
      expect.objectContaining({ name: 'NVIDIA A30', level: 'OK' }),
    );
    const root = result.snapshot.disks.find((disk) => disk.mountPoint === '/');
    // 792664616960 / (792664616960 + 100217257984) = 88.8% (giống Use% của df) → WARNING.
    expect(root).toEqual(expect.objectContaining({ usagePercent: 88.8, level: 'WARNING' }));
    expect(new Set(result.snapshot.disks.map((disk) => disk.filesystem)).size).toBe(
      result.snapshot.disks.length,
    );
  });
});
