import { Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { ServerStatus } from '@sms/shared-types';

import { monitoringConfig } from '../../config/monitoring.config';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import { ServerStatusService } from '../servers/server-status.service';

interface ServerState {
  id: string;
  name: string;
  status: ServerStatus;
  consecutiveFailures: number;
}

/**
 * ONLINE ⇄ OFFLINE theo kết quả thu thập. OFFLINE chỉ sau N lần lỗi liên tiếp để một lần
 * mạng chập chờn không làm dashboard nhấp nháy. Chỉ ghi DB/log khi trạng thái đổi.
 */
@Injectable()
export class ServerAvailabilityTracker {
  private readonly logger = new Logger(ServerAvailabilityTracker.name);

  constructor(
    private readonly serverStatus: ServerStatusService,
    private readonly publisher: RealtimePublisher,
    @Inject(monitoringConfig.KEY) private readonly config: ConfigType<typeof monitoringConfig>,
  ) {}

  async onSuccess(server: ServerState, seenAt: Date): Promise<void> {
    if (server.status === ServerStatus.ONLINE && server.consecutiveFailures === 0) return;
    await this.serverStatus.markReachable(server.id, seenAt);
    if (server.status !== ServerStatus.ONLINE) {
      this.logger.log(`${server.name}: ${server.status} → ONLINE`);
      this.publisher.publishStatus({
        serverId: server.id,
        status: ServerStatus.ONLINE,
        lastSeenAt: seenAt.toISOString(),
      });
    }
  }

  async onFailure(server: ServerState, reason: string): Promise<void> {
    const failures = server.consecutiveFailures + 1;
    const becomesOffline =
      failures >= this.config.offlineAfterFailures && server.status !== ServerStatus.OFFLINE;
    await this.serverStatus.recordFailure(server.id, failures, becomesOffline);
    if (becomesOffline) {
      this.logger.warn(`${server.name}: → OFFLINE sau ${failures} lần lỗi (${reason})`);
      this.publisher.publishStatus({
        serverId: server.id,
        status: ServerStatus.OFFLINE,
        lastSeenAt: null,
      });
    }
  }
}
