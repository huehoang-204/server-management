import { Injectable } from '@nestjs/common';
import {
  type ActiveUsersSnapshot,
  RealtimeEvent,
  type ServerMetricSnapshot,
  type ServerStatusEvent,
} from '@sms/shared-types';

import { serverRoom, serverUsersRoom } from './realtime-rooms';
import { RealtimeGateway } from './realtime.gateway';

/** API một chiều cho các module nghiệp vụ đẩy dữ liệu ra client (không biết gì về Socket.IO). */
@Injectable()
export class RealtimePublisher {
  constructor(private readonly gateway: RealtimeGateway) {}

  publishMetrics(snapshot: ServerMetricSnapshot): void {
    this.gateway.server?.to(serverRoom(snapshot.serverId)).emit(RealtimeEvent.METRICS, snapshot);
  }

  publishActiveUsers(snapshot: ActiveUsersSnapshot): void {
    this.gateway.server?.to(serverUsersRoom(snapshot.serverId)).emit(RealtimeEvent.USERS, snapshot);
  }

  publishStatus(event: ServerStatusEvent): void {
    this.gateway.server?.to(serverRoom(event.serverId)).emit(RealtimeEvent.STATUS, event);
  }
}
