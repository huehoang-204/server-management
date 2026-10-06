import { type MetricRange } from '@sms/shared-types';

export const monitoringQueryKeys = {
  all: ['monitoring'] as const,
  latest: (serverId: string) => [...monitoringQueryKeys.all, 'latest', serverId] as const,
  history: (serverId: string, range: MetricRange) =>
    [...monitoringQueryKeys.all, 'history', serverId, range] as const,
  live: (serverId: string) => [...monitoringQueryKeys.all, 'live', serverId] as const,
  activeUsers: (serverId: string) =>
    [...monitoringQueryKeys.all, 'active-users', serverId] as const,
  thresholds: ['settings', 'thresholds'] as const,
};
