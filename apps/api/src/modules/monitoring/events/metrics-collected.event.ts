import { type ActiveUser, type ServerMetricSnapshot } from '@sms/shared-types';

export const METRICS_COLLECTED_EVENT = 'monitoring.metrics-collected';

/** Phát sau mỗi lần thu thập thành công — sessions (và alerts ở Phase 10) lắng nghe. */
export class MetricsCollectedEvent {
  constructor(
    readonly snapshot: ServerMetricSnapshot,
    readonly activeUsers: ActiveUser[],
  ) {}
}
