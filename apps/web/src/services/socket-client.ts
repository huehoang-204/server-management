import { REALTIME_NAMESPACE } from '@sms/shared-types';
import { io, type Socket } from 'socket.io-client';

import { useAuthStore } from '@/stores/auth.store';

let socket: Socket | null = null;

/**
 * Một kết nối Socket.IO cho cả ứng dụng, cùng origin (production: Nginx /socket.io/;
 * dev: Next rewrite). Token đọc lại mỗi lần (re)connect nên luôn là token mới nhất.
 */
export function getRealtimeSocket(): Socket {
  socket ??= io(REALTIME_NAMESPACE, {
    path: '/socket.io/',
    autoConnect: false,
    auth: (callback) => callback({ token: useAuthStore.getState().accessToken }),
  });
  return socket;
}
