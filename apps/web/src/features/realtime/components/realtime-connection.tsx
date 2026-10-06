'use client';

import { useRealtimeConnection } from '../hooks/use-realtime-connection';

/** Gắn một lần trong layout đã đăng nhập. Không render gì. */
export function RealtimeConnection() {
  useRealtimeConnection();
  return null;
}
