import {
  type ActiveUsersSnapshot,
  type MetricHistoryPoint,
  RealtimeEvent,
  type ServerMetricSnapshot,
  type ServerStatusEvent,
} from '@sms/shared-types';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { serverQueryKeys } from '@/features/servers/query-keys';
import { getRealtimeSocket } from '@/services/socket-client';

import { appendLivePoint, toLivePoint } from '../live-points';
import { monitoringQueryKeys } from '../query-keys';

/**
 * Đăng ký nhận realtime của một server và ghi thẳng vào cache TanStack Query — component
 * đọc cùng query key dù dữ liệu đến từ REST hay WebSocket. Tự đăng ký lại sau khi reconnect.
 */
export function useServerSubscription(serverId: string | null): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!serverId) return;
    const socket = getRealtimeSocket();
    // Ack thất bại = không có quyền xem server; REST cùng trang đã hiển thị lỗi tương ứng.
    const subscribe = () => socket.emit(RealtimeEvent.SUBSCRIBE, { serverId });

    const onMetrics = (snapshot: ServerMetricSnapshot) => {
      if (snapshot.serverId !== serverId) return;
      queryClient.setQueryData(monitoringQueryKeys.latest(serverId), snapshot);
      queryClient.setQueryData<MetricHistoryPoint[]>(monitoringQueryKeys.live(serverId), (points) =>
        appendLivePoint(points, toLivePoint(snapshot)),
      );
    };
    const onUsers = (snapshot: ActiveUsersSnapshot) => {
      if (snapshot.serverId === serverId)
        queryClient.setQueryData(monitoringQueryKeys.activeUsers(serverId), snapshot);
    };
    const onStatus = (event: ServerStatusEvent) => {
      if (event.serverId === serverId)
        void queryClient.invalidateQueries({ queryKey: serverQueryKeys.all });
    };

    socket.on('connect', subscribe);
    socket.on(RealtimeEvent.METRICS, onMetrics);
    socket.on(RealtimeEvent.USERS, onUsers);
    socket.on(RealtimeEvent.STATUS, onStatus);
    if (socket.connected) subscribe();

    return () => {
      socket.off('connect', subscribe);
      socket.off(RealtimeEvent.METRICS, onMetrics);
      socket.off(RealtimeEvent.USERS, onUsers);
      socket.off(RealtimeEvent.STATUS, onStatus);
      if (socket.connected) socket.emit(RealtimeEvent.UNSUBSCRIBE, { serverId });
    };
  }, [serverId, queryClient]);
}
