import { Injectable } from '@nestjs/common';

import { ServerStatus } from '../../generated/prisma/client';

import { ServersRepository } from './servers.repository';

/**
 * Cập nhật trạng thái sẵn sàng của server (dùng bởi monitoring). Chỉ ghi DB khi trạng thái
 * thực sự đổi để chu kỳ 5 giây không tạo một UPDATE mỗi lần.
 */
@Injectable()
export class ServerStatusService {
  constructor(private readonly servers: ServersRepository) {}

  async markReachable(serverId: string, seenAt: Date): Promise<void> {
    await this.servers.update(serverId, {
      status: ServerStatus.ONLINE,
      consecutiveFailures: 0,
      lastSeenAt: seenAt,
    });
  }

  async recordFailure(
    serverId: string,
    consecutiveFailures: number,
    markOffline: boolean,
  ): Promise<void> {
    await this.servers.update(serverId, {
      consecutiveFailures,
      ...(markOffline ? { status: ServerStatus.OFFLINE } : {}),
    });
  }

  async touchLastSeen(serverId: string, seenAt: Date): Promise<void> {
    await this.servers.update(serverId, { lastSeenAt: seenAt });
  }
}
