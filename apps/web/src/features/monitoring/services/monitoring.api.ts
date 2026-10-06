import {
  type ActiveUsersSnapshot,
  type MetricHistory,
  type MetricRange,
  type ServerMetricSnapshot,
  type ThresholdSettings,
} from '@sms/shared-types';

import { apiRequest } from '@/services/http-client';

export function getLatestMetrics(serverId: string): Promise<ServerMetricSnapshot | null> {
  return apiRequest<ServerMetricSnapshot | null>(`/servers/${serverId}/metrics/latest`);
}

export function getMetricHistory(serverId: string, range: MetricRange): Promise<MetricHistory> {
  return apiRequest<MetricHistory>(`/servers/${serverId}/metrics/history?range=${range}`);
}

export function getActiveUsers(serverId: string): Promise<ActiveUsersSnapshot | null> {
  return apiRequest<ActiveUsersSnapshot | null>(`/servers/${serverId}/active-users`);
}

export function getThresholds(): Promise<ThresholdSettings> {
  return apiRequest<ThresholdSettings>('/settings/thresholds');
}
