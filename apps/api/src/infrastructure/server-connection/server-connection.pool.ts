import { Injectable, type OnModuleDestroy } from '@nestjs/common';

import { ServerConnectionFactory } from './server-connection.factory';
import { type ServerConnection } from './server-connection.interface';
import { type ConnectionTarget } from './types/connection-target.type';

const IDLE_TIMEOUT_MS = 5 * 60_000;

interface PooledConnection {
  connection: ServerConnection;
  configVersion: string;
  idleTimer: NodeJS.Timeout;
}

/**
 * Giữ một kết nối mỗi server để monitoring (Phase 6) không phải bắt tay SSH mỗi 5 giây.
 * Cấu hình đổi (configVersion khác) → đóng kết nối cũ, mở lại. Không dùng → tự đóng sau 5 phút.
 */
@Injectable()
export class ServerConnectionPool implements OnModuleDestroy {
  private readonly connections = new Map<string, PooledConnection>();

  constructor(private readonly factory: ServerConnectionFactory) {}

  async acquire(target: ConnectionTarget): Promise<ServerConnection> {
    const existing = this.connections.get(target.serverId);
    if (existing && existing.configVersion === target.configVersion) {
      existing.idleTimer.refresh();
      return existing.connection;
    }
    if (existing) await this.release(target.serverId);

    const connection = this.factory.create(target);
    const idleTimer = setTimeout(() => void this.release(target.serverId), IDLE_TIMEOUT_MS);
    idleTimer.unref();
    this.connections.set(target.serverId, {
      connection,
      configVersion: target.configVersion,
      idleTimer,
    });
    return connection;
  }

  async release(serverId: string): Promise<void> {
    const pooled = this.connections.get(serverId);
    if (!pooled) return;
    this.connections.delete(serverId);
    clearTimeout(pooled.idleTimer);
    await pooled.connection.disconnect();
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([...this.connections.keys()].map((serverId) => this.release(serverId)));
  }
}
