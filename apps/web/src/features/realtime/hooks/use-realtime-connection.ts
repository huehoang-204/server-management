import { RealtimeEvent } from '@sms/shared-types';
import { useEffect } from 'react';

import { refreshSession } from '@/services/session-refresh';
import { getRealtimeSocket } from '@/services/socket-client';
import { useAuthStore } from '@/stores/auth.store';
import { useRealtimeStore } from '@/stores/realtime.store';

/**
 * Giữ kết nối realtime trong suốt phiên đăng nhập. Token hết hạn (lúc kết nối hoặc khi
 * đang kết nối) → refresh phiên rồi kết nối lại; đăng xuất → ngắt.
 */
export function useRealtimeConnection(): void {
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated');
  const setConnectionState = useRealtimeStore((state) => state.setConnectionState);

  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getRealtimeSocket();
    const reconnectWithFreshToken = async () => {
      if (await refreshSession()) socket.connect();
    };
    const onConnect = () => setConnectionState('connected');
    const onDisconnect = () => setConnectionState('disconnected');
    const onConnectError = (error: Error) => {
      setConnectionState('disconnected');
      if (error.message === RealtimeEvent.AUTH_EXPIRED) void reconnectWithFreshToken();
    };
    const onAuthExpired = () => void reconnectWithFreshToken();

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on(RealtimeEvent.AUTH_EXPIRED, onAuthExpired);
    setConnectionState('connecting');
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off(RealtimeEvent.AUTH_EXPIRED, onAuthExpired);
      socket.disconnect();
      setConnectionState('idle');
    };
  }, [isAuthenticated, setConnectionState]);
}
