export type HealthStatus = 'ok' | 'degraded' | 'error';

export type ComponentStatus = 'up' | 'down';

/** Response của GET /api/health — ngoại lệ của format { success, data } (xem docs/architecture/deployment.md). */
export interface HealthReport {
  status: HealthStatus;
  database: 'connected' | 'disconnected';
  timestamp: string;
  checks: {
    api: ComponentStatus;
    database: ComponentStatus;
  };
}
