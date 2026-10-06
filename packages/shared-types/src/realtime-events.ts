import { type ActiveUsersSnapshot, type ServerMetricSnapshot } from './monitoring';
import { type ServerStatus } from './servers';

/** Namespace Socket.IO và tên event dùng chung client/server. */
export const REALTIME_NAMESPACE = '/realtime';

export const RealtimeEvent = {
  SUBSCRIBE: 'server:subscribe',
  UNSUBSCRIBE: 'server:unsubscribe',
  METRICS: 'server.metrics',
  STATUS: 'server.status',
  USERS: 'server.users',
  ALERTS: 'server.alerts',
  AUTH_EXPIRED: 'auth.expired',
} as const;

export interface ServerStatusEvent {
  serverId: string;
  status: ServerStatus;
  lastSeenAt: string | null;
}

export interface SubscribeRequest {
  serverId: string;
}

export type SubscribeAck = { ok: true } | { ok: false; error: string };

/** Payload theo từng event server → client. */
export interface RealtimeServerEvents {
  [RealtimeEvent.METRICS]: ServerMetricSnapshot;
  [RealtimeEvent.STATUS]: ServerStatusEvent;
  [RealtimeEvent.USERS]: ActiveUsersSnapshot;
}
