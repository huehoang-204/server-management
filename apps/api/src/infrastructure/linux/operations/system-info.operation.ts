import { sectionMarker } from '../parsers/section-splitter';
import { parseSystemInfo, type SystemInfoSnapshot } from '../parsers/system-info.parser';

import { type AllowedOperation, rejectParams } from './allowed-operation.interface';

/** Script hằng số, chỉ đọc — không ghép bất kỳ input nào từ người dùng. */
export const SYSTEM_INFO_SCRIPT = [
  sectionMarker('hostname'),
  'hostname',
  sectionMarker('os-release'),
  'cat /etc/os-release',
  sectionMarker('kernel'),
  'uname -r',
  sectionMarker('cpu'),
  'nproc',
  sectionMarker('meminfo'),
  "grep '^MemTotal:' /proc/meminfo",
  sectionMarker('uptime'),
  'cat /proc/uptime',
].join('\n');

export const systemInfoOperation: AllowedOperation<void, SystemInfoSnapshot> = {
  id: 'system.info',
  privileged: false,
  validateParams: rejectParams,
  buildCommand: () => ['/bin/sh', '-c', SYSTEM_INFO_SCRIPT],
  parseOutput: ({ stdout }) => parseSystemInfo(stdout),
};
