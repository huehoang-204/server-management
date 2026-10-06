import { readFileSync } from 'node:fs';
import path from 'node:path';

import { parseOsRelease } from './os-release.parser';
import { splitSections } from './section-splitter';
import { parseSystemInfo } from './system-info.parser';

const UBUNTU_FIXTURE = readFileSync(
  path.join(__dirname, '__fixtures__/system-info.ubuntu-22.04.txt'),
  'utf8',
);

describe('splitSections', () => {
  it('tách theo marker, bỏ phần trước marker đầu tiên', () => {
    const sections = splitSections('noise\n@@SECTION:a@@\n1\n2\n@@SECTION:b@@\n\n3\n');
    expect([...sections.entries()]).toEqual([
      ['a', '1\n2'],
      ['b', '3'],
    ]);
  });
});

describe('parseOsRelease', () => {
  it('bỏ nháy đơn/kép, bỏ dòng comment', () => {
    expect(
      parseOsRelease('# c\nNAME="Ubuntu"\nVERSION_ID=\'22.04\'\nPRETTY_NAME=Ubuntu 22.04.5 LTS'),
    ).toEqual({
      name: 'Ubuntu',
      versionId: '22.04',
      prettyName: 'Ubuntu 22.04.5 LTS',
    });
  });
});

describe('parseSystemInfo', () => {
  it('đọc đúng output thật của Ubuntu 22.04', () => {
    const info = parseSystemInfo(UBUNTU_FIXTURE);
    expect(info.hostname).toBe('lab-server-01');
    expect(info.osName).toBe('Ubuntu');
    expect(info.osVersion).toBe('22.04');
    expect(info.kernelVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(info.cpuCores).toBe(40);
    expect(info.totalMemoryBytes).toBeGreaterThan(100 * 1024 ** 3);
    expect(info.uptimeSeconds).toBeGreaterThan(0);
  });

  it('thiếu section / giá trị lỗi → null thay vì NaN', () => {
    const info = parseSystemInfo('@@SECTION:cpu@@\nabc\n@@SECTION:meminfo@@\ngarbage');
    expect(info).toEqual({
      hostname: null,
      osName: null,
      osVersion: null,
      kernelVersion: null,
      cpuCores: null,
      totalMemoryBytes: null,
      uptimeSeconds: null,
    });
  });
});
