import { parseMetricsSnapshot, type RawMetricsSnapshot } from '../parsers/metrics-snapshot.parser';
import { sectionMarker } from '../parsers/section-splitter';

import { type AllowedOperation, rejectParams } from './allowed-operation.interface';

const DF_EXCLUDED_TYPES = ['tmpfs', 'devtmpfs', 'squashfs', 'overlay', 'efivarfs']
  .map((type) => `-x ${type}`)
  .join(' ');

/**
 * Script hằng số, chỉ đọc — một lần exec cho mọi số liệu của một chu kỳ giám sát.
 * Từng lệnh có thể thiếu trên một số máy (vd: không có GPU) → không làm hỏng cả snapshot;
 * parser tự kiểm tra các section bắt buộc. Kết thúc bằng `exit 0` vì lý do đó.
 */
export const METRICS_SNAPSHOT_SCRIPT = [
  sectionMarker('clock'),
  'date +%s; date +%z; getconf CLK_TCK; nproc',
  sectionMarker('cpu'),
  'head -n 1 /proc/stat',
  sectionMarker('loadavg'),
  'cat /proc/loadavg',
  sectionMarker('uptime'),
  'cat /proc/uptime',
  sectionMarker('meminfo'),
  'cat /proc/meminfo',
  sectionMarker('net-dev'),
  'cat /proc/net/dev',
  sectionMarker('df'),
  // -l: chỉ ổ cục bộ (NFS treo không kéo cả snapshot); timeout phòng trường hợp ổ lỗi.
  `timeout 5 df -l -B1 --output=source,fstype,size,used,avail,target ${DF_EXCLUDED_TYPES} 2>/dev/null`,
  sectionMarker('ps'),
  'ps -eo pid=,uid=,user:32=,rss=,comm=',
  sectionMarker('pid-stat'),
  // CPU time chính xác tới tick (1/CLK_TCK giây) — `ps -o times` chỉ chính xác tới giây.
  'cat /proc/[0-9]*/stat 2>/dev/null',
  sectionMarker('who'),
  'who --ips 2>/dev/null',
  sectionMarker('gpu'),
  'command -v nvidia-smi >/dev/null 2>&1 && nvidia-smi --query-gpu=index,name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw --format=csv,noheader,nounits 2>/dev/null',
  sectionMarker('gpu-processes'),
  'command -v nvidia-smi >/dev/null 2>&1 && nvidia-smi --query-compute-apps=pid,used_memory --format=csv,noheader,nounits 2>/dev/null',
  'exit 0',
].join('\n');

export const metricsSnapshotOperation: AllowedOperation<void, RawMetricsSnapshot> = {
  id: 'metrics.snapshot',
  privileged: false,
  timeoutMs: 15_000,
  validateParams: rejectParams,
  buildCommand: () => ['/bin/sh', '-c', METRICS_SNAPSHOT_SCRIPT],
  parseOutput: ({ stdout }) => parseMetricsSnapshot(stdout),
};
