import { readFileSync } from 'node:fs';
import path from 'node:path';

import { parseDf } from './df.parser';
import {
  MetricsParseError,
  parseMetricsSnapshot,
  serverLocalDate,
} from './metrics-snapshot.parser';
import { isPhysicalInterface, parseNetDev } from './net-dev.parser';
import { parseGpuReadings } from './nvidia-smi.parser';
import { parseProcessCpuTicks } from './proc-pid-stat.parser';
import { parseCpuTimes } from './proc-stat.parser';
import { parseWho } from './who.parser';

const A30_FIXTURE = readFileSync(
  path.join(__dirname, '__fixtures__/metrics-snapshot.a30.txt'),
  'utf8',
);

describe('parseMetricsSnapshot (output thật của máy A30, đã ẩn danh)', () => {
  const snapshot = parseMetricsSnapshot(A30_FIXTURE);

  it('đọc đồng hồ, số core, CPU và RAM', () => {
    expect(snapshot.cpuCores).toBe(40);
    expect(snapshot.clockTicksPerSecond).toBe(100);
    expect(snapshot.utcOffset).toBe('+0700');
    expect(snapshot.cpuTimes.total).toBeGreaterThan(snapshot.cpuTimes.idle);
    expect(snapshot.memory.totalBytes).toBeGreaterThan(snapshot.memory.availableBytes);
  });

  it('ghép process với CPU tick theo PID', () => {
    expect(snapshot.processes.length).toBeGreaterThan(10);
    const matched = snapshot.processes.filter((process) => snapshot.cpuTicksByPid.has(process.pid));
    expect(matched.length).toBe(snapshot.processes.length);
  });

  it('đọc ổ đĩa, GPU A30 và process GPU', () => {
    expect(snapshot.filesystems.map((fs) => fs.mountPoint)).toEqual(
      expect.arrayContaining(['/', '/hdd3']),
    );
    expect(snapshot.gpus).toEqual([
      expect.objectContaining({
        index: 0,
        name: 'NVIDIA A30',
        memoryTotalBytes: 24576 * 1024 ** 2,
      }),
    ]);
    expect(snapshot.gpuProcesses[0]?.memoryUsedBytes).toBe(864 * 1024 ** 2);
  });

  it('đọc cả hai định dạng giờ của who (locale C và ISO)', () => {
    expect(snapshot.sessions.map((session) => session.localLoginTime)).toEqual([
      expect.stringMatching(/^\d{4}-10-02 15:31$/),
      '2026-10-06 08:15',
    ]);
    expect(snapshot.sessions[1]?.remoteHost).toBe('10.0.0.37');
  });

  it('chỉ tính interface vật lý', () => {
    expect(snapshot.interfaces.some((iface) => iface.name.startsWith('veth'))).toBe(true);
    expect(isPhysicalInterface('veth308e8fd')).toBe(false);
    expect(isPhysicalInterface('lo')).toBe(false);
    expect(isPhysicalInterface('eno1')).toBe(true);
  });

  it('thiếu CPU/RAM → MetricsParseError; thiếu GPU/who → rỗng', () => {
    expect(() => parseMetricsSnapshot('@@SECTION:clock@@\n1\n+0700\n100\n4')).toThrow(
      MetricsParseError,
    );
    const withoutGpu = parseMetricsSnapshot(A30_FIXTURE.replace(/@@SECTION:gpu@@[\s\S]*$/, ''));
    expect(withoutGpu.gpus).toEqual([]);
  });
});

describe('các parser đơn lẻ', () => {
  it('parseCpuTimes: idle gồm cả iowait, không cộng guest hai lần', () => {
    expect(parseCpuTimes('cpu  100 0 50 800 50 0 0 0 30 0')).toEqual({
      total: 1000,
      idle: 850,
      iowait: 50,
    });
  });

  it('parseProcessCpuTicks: comm chứa dấu cách và ngoặc', () => {
    const line =
      '42 (my (weird) proc) S 1 42 42 0 -1 4194560 100 0 0 0 250 70 0 0 20 0 1 0 100 1000 10';
    expect(parseProcessCpuTicks(line).get(42)).toBe(320);
  });

  it('parseDf: mount point có khoảng trắng, bỏ header', () => {
    const output =
      'Filesystem Type 1B-blocks Used Avail Mounted on\n/dev/sdz ext4 100 40 60 /mnt/my data';
    expect(parseDf(output)).toEqual([
      {
        filesystem: '/dev/sdz',
        fsType: 'ext4',
        totalBytes: 100,
        usedBytes: 40,
        availableBytes: 60,
        mountPoint: '/mnt/my data',
      },
    ]);
  });

  it('parseNetDev: bỏ dòng header', () => {
    const output = 'Inter-|   Receive\n face |bytes\n  eno1: 1000 1 0 0 0 0 0 0 2000 1 0 0 0 0 0 0';
    expect(parseNetDev(output)).toEqual([{ name: 'eno1', rxBytes: 1000, txBytes: 2000 }]);
  });

  it('parseGpuReadings: "[N/A]" → null', () => {
    expect(parseGpuReadings('0, Tesla T4, 5, 100, 15360, [N/A], [N/A]')[0]).toEqual(
      expect.objectContaining({
        temperatureCelsius: null,
        powerWatts: null,
        utilizationPercent: 5,
      }),
    );
  });

  it('parseWho: phiên tháng 12 xem vào tháng 1 → năm trước', () => {
    const sessions = parseWho('alice pts/1 Dec 31 23:50 (10.0.0.1)', {
      year: 2027,
      month: 1,
      day: 2,
    });
    expect(sessions[0]?.localLoginTime).toBe('2026-12-31 23:50');
  });

  it('serverLocalDate: áp offset múi giờ', () => {
    // 2026-10-05T20:00:00Z = 2026-10-06 03:00 giờ +0700.
    expect(serverLocalDate(Date.UTC(2026, 9, 5, 20) / 1000, '+0700')).toEqual({
      year: 2026,
      month: 10,
      day: 6,
    });
  });
});
