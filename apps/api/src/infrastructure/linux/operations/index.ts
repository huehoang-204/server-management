import { connectionProbeOperation } from './connection-probe.operation';
import { metricsSnapshotOperation } from './metrics-snapshot.operation';
import { type RegisteredOperation } from './operation.registry';
import { systemInfoOperation } from './system-info.operation';

/** Danh sách đầy đủ operation được phép. Thêm operation mới = thêm vào đây (có review). */
export const LINUX_OPERATIONS: readonly RegisteredOperation[] = [
  connectionProbeOperation,
  systemInfoOperation,
  metricsSnapshotOperation,
];
