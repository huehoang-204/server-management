import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import {
  PermissionCode,
  REALTIME_NAMESPACE,
  RealtimeEvent,
  type SubscribeAck,
} from '@sms/shared-types';
import { type Namespace, type Socket } from 'socket.io';

import { ServersQueryService } from '../servers/servers-query.service';

import { RealtimeAuthenticator, type RealtimeIdentity } from './realtime-authenticator.service';
import { serverRoom, serverUsersRoom } from './realtime-rooms';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface SocketData {
  identity?: RealtimeIdentity;
  expiryTimer?: NodeJS.Timeout;
}

type RealtimeSocket = Socket<
  Record<string, never>,
  Record<string, never>,
  Record<string, never>,
  SocketData
>;

/**
 * Kênh realtime: client xác thực bằng access token lúc handshake, rồi đăng ký theo server.
 * Token sai/hết hạn lúc kết nối → `connect_error` với message `auth.expired`;
 * hết hạn khi đang kết nối → event `auth.expired` rồi ngắt. Client refresh rồi kết nối lại.
 */
@WebSocketGateway({ namespace: REALTIME_NAMESPACE })
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server!: Namespace;

  constructor(
    private readonly authenticator: RealtimeAuthenticator,
    private readonly serversQuery: ServersQueryService,
  ) {}

  /**
   * Xác thực trong middleware (chạy TRƯỚC khi kết nối được chấp nhận): client chỉ nhận
   * `connect` khi đã xác thực xong → không có race giữa connect và subscribe đầu tiên.
   */
  afterInit(namespace: Namespace): void {
    namespace.use((socket, next) => {
      void this.authenticate(socket as RealtimeSocket)
        .then(() => next())
        .catch((error: unknown) => {
          this.logger.debug(`Từ chối kết nối realtime: ${(error as Error).message}`);
          next(new Error(RealtimeEvent.AUTH_EXPIRED));
        });
    });
  }

  handleConnection(client: RealtimeSocket): void {
    const expiresAt = client.data.identity?.tokenExpiresAt.getTime() ?? 0;
    client.data.expiryTimer = setTimeout(
      () => this.expire(client),
      Math.max(0, expiresAt - Date.now()),
    );
  }

  private async authenticate(client: RealtimeSocket): Promise<void> {
    const identity = await this.authenticator.authenticate(client.handshake.auth?.token);
    if (!identity.permissions.has(PermissionCode.SERVER_MONITOR)) {
      throw new Error('Thiếu quyền SERVER_MONITOR');
    }
    client.data.identity = identity;
  }

  handleDisconnect(client: RealtimeSocket): void {
    clearTimeout(client.data.expiryTimer);
  }

  /** Token hết hạn khi đang kết nối → báo client refresh token rồi kết nối lại. */
  private expire(client: RealtimeSocket): void {
    this.server.to(client.id).emit(RealtimeEvent.AUTH_EXPIRED);
    client.disconnect(true);
  }

  @SubscribeMessage(RealtimeEvent.SUBSCRIBE)
  async subscribe(
    @ConnectedSocket() client: RealtimeSocket,
    @MessageBody() body: unknown,
  ): Promise<SubscribeAck> {
    const identity = client.data.identity;
    const serverId = (body as { serverId?: unknown } | null)?.serverId;
    if (!identity) return { ok: false, error: 'UNAUTHORIZED' };
    if (typeof serverId !== 'string' || !UUID_PATTERN.test(serverId))
      return { ok: false, error: 'VALIDATION_FAILED' };

    try {
      // Cùng data scope với REST: không được xem server → coi như không tồn tại.
      await this.serversQuery.get(identity.user, serverId);
    } catch {
      return { ok: false, error: 'SERVER_NOT_FOUND' };
    }
    await client.join(serverRoom(serverId));
    if (identity.permissions.has(PermissionCode.USER_VIEW))
      await client.join(serverUsersRoom(serverId));
    return { ok: true };
  }

  @SubscribeMessage(RealtimeEvent.UNSUBSCRIBE)
  async unsubscribe(
    @ConnectedSocket() client: RealtimeSocket,
    @MessageBody() body: unknown,
  ): Promise<SubscribeAck> {
    const serverId = (body as { serverId?: unknown } | null)?.serverId;
    if (typeof serverId !== 'string') return { ok: false, error: 'VALIDATION_FAILED' };
    await client.leave(serverRoom(serverId));
    await client.leave(serverUsersRoom(serverId));
    return { ok: true };
  }
}
