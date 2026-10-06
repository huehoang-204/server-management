import { Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { alertConfig } from '../../config/alert.config';
import { monitoringConfig } from '../../config/monitoring.config';
import { metricsSnapshotOperation } from '../../infrastructure/linux/operations/metrics-snapshot.operation';
import { ServerConnectionPool } from '../../infrastructure/server-connection/server-connection.pool';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import { ServerCredentialService } from '../servers/server-credential.service';
import { type ServerWithCredentialMetadata } from '../servers/servers.repository';

import { buildSnapshot, type SamplingState } from './calculators/snapshot.builder';
import { METRICS_COLLECTED_EVENT, MetricsCollectedEvent } from './events/metrics-collected.event';
import { LatestSnapshotStore } from './latest-snapshot.store';
import { ServerAvailabilityTracker } from './server-availability.tracker';

/** Một lần thu thập cho một server: đọc → tính delta → lưu bản mới nhất → đẩy realtime → phát event. */
@Injectable()
export class MetricsCollectorService {
  private readonly samplingStates = new Map<string, SamplingState>();

  constructor(
    private readonly credentials: ServerCredentialService,
    private readonly connectionPool: ServerConnectionPool,
    private readonly latestStore: LatestSnapshotStore,
    private readonly publisher: RealtimePublisher,
    private readonly availability: ServerAvailabilityTracker,
    private readonly events: EventEmitter2,
    @Inject(monitoringConfig.KEY) private readonly monitoring: ConfigType<typeof monitoringConfig>,
    @Inject(alertConfig.KEY) private readonly thresholds: ConfigType<typeof alertConfig>,
  ) {}

  async collect(server: ServerWithCredentialMetadata): Promise<void> {
    const collectedAt = new Date();
    let result: ReturnType<typeof buildSnapshot>;
    try {
      const connection = await this.connectionPool.acquire(
        await this.credentials.buildConnectionTarget(server),
      );
      const raw = await connection.executeAllowedOperation(metricsSnapshotOperation, undefined);
      result = buildSnapshot({
        serverId: server.id,
        collectedAt,
        raw,
        previous: this.samplingStates.get(server.id),
        thresholds: this.thresholds,
        activity: {
          activeCpuCorePercent: this.monitoring.userActiveCpuCorePercent,
          activeRssBytes: this.monitoring.userActiveRssBytes,
        },
      });
    } catch (error) {
      // Kết nối hỏng → bỏ khỏi pool và quên mẫu cũ (delta sau khi nối lại sẽ không đúng).
      await this.connectionPool.release(server.id);
      this.samplingStates.delete(server.id);
      await this.availability.onFailure(
        server,
        error instanceof Error ? error.message : String(error),
      );
      return;
    }

    this.samplingStates.set(server.id, result.nextState);
    await this.availability.onSuccess(server, collectedAt);
    if (result.kind === 'warmup') return;

    this.latestStore.set({ snapshot: result.snapshot, activeUsers: result.activeUsers });
    this.publisher.publishMetrics(result.snapshot);
    this.publisher.publishActiveUsers({
      serverId: server.id,
      collectedAt: result.snapshot.collectedAt,
      users: result.activeUsers,
    });
    this.events.emit(
      METRICS_COLLECTED_EVENT,
      new MetricsCollectedEvent(result.snapshot, result.activeUsers),
    );
  }

  forget(serverId: string): void {
    this.samplingStates.delete(serverId);
    this.latestStore.delete(serverId);
  }
}
