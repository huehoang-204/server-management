import { type MetricHistoryPoint, type MetricRange } from '@sms/shared-types';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { monitoringQueryKeys } from '../query-keys';
import {
  getActiveUsers,
  getLatestMetrics,
  getMetricHistory,
  getThresholds,
} from '../services/monitoring.api';

/** Lấy lần đầu qua REST; sau đó realtime ghi đè vào cùng cache (không polling). */
export function useLatestMetrics(serverId: string) {
  return useQuery({
    queryKey: monitoringQueryKeys.latest(serverId),
    queryFn: () => getLatestMetrics(serverId),
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useActiveUsers(serverId: string, enabled: boolean) {
  return useQuery({
    queryKey: monitoringQueryKeys.activeUsers(serverId),
    queryFn: () => getActiveUsers(serverId),
    staleTime: Number.POSITIVE_INFINITY,
    enabled,
  });
}

/** Lịch sử theo bucket; tự làm mới mỗi phút để các bucket mới ghi DB xuất hiện. */
export function useMetricHistory(serverId: string, range: MetricRange) {
  return useQuery({
    queryKey: monitoringQueryKeys.history(serverId, range),
    queryFn: () => getMetricHistory(serverId, range),
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
}

/** Điểm realtime tích luỹ phía client (chỉ ghi bởi useServerSubscription). */
export function useLivePoints(serverId: string): MetricHistoryPoint[] {
  const query = useQuery<MetricHistoryPoint[]>({
    queryKey: monitoringQueryKeys.live(serverId),
    queryFn: () => [],
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
  });
  return query.data ?? [];
}

export function useThresholds() {
  return useQuery({
    queryKey: monitoringQueryKeys.thresholds,
    queryFn: getThresholds,
    staleTime: 10 * 60_000,
  });
}
