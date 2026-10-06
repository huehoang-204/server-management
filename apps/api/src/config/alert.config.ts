import { registerAs } from '@nestjs/config';
import { type LevelThreshold, type ThresholdSettings } from '@sms/shared-types';

function threshold(prefix: string, warning: number, critical: number): LevelThreshold {
  return {
    warning: Number(process.env[`${prefix}_WARNING`] ?? warning),
    critical: Number(process.env[`${prefix}_CRITICAL`] ?? critical),
  };
}

/** Ngưỡng (%) dùng chung cho mức hiển thị (OK/WARNING/CRITICAL) và cảnh báo (Phase 10). */
export const alertConfig = registerAs(
  'alert',
  (): Omit<ThresholdSettings, 'monitorIntervalMs'> => ({
    cpu: threshold('ALERT_CPU', 80, 90),
    memory: threshold('ALERT_MEMORY', 80, 90),
    disk: threshold('ALERT_DISK', 80, 90),
    gpuMemory: threshold('ALERT_GPU_MEMORY', 85, 95),
  }),
);
