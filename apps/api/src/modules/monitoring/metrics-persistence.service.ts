import { Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';

import { monitoringConfig } from '../../config/monitoring.config';
import { ServerStatusService } from '../servers/server-status.service';

import { LatestSnapshotStore } from './latest-snapshot.store';
import { MetricsRepository } from './metrics.repository';

const DAY_MS = 24 * 60 * 60_000;

/** Ghi snapshot mới nhất của từng server xuống DB theo nhịp thưa, và dọn dữ liệu quá hạn. */
@Injectable()
export class MetricsPersistenceService {
  private readonly logger = new Logger(MetricsPersistenceService.name);
  private readonly lastPersistedAt = new Map<string, string>();

  constructor(
    private readonly latestStore: LatestSnapshotStore,
    private readonly metrics: MetricsRepository,
    private readonly serverStatus: ServerStatusService,
    @Inject(monitoringConfig.KEY) private readonly config: ConfigType<typeof monitoringConfig>,
  ) {}

  async persistLatest(): Promise<void> {
    for (const [serverId, sample] of this.latestStore.entries()) {
      if (this.lastPersistedAt.get(serverId) === sample.snapshot.collectedAt) continue;
      try {
        await this.metrics.saveSnapshot(sample.snapshot, sample.activeUsers);
        await this.serverStatus.touchLastSeen(serverId, new Date(sample.snapshot.collectedAt));
        this.lastPersistedAt.set(serverId, sample.snapshot.collectedAt);
      } catch (error) {
        this.logger.error(`Ghi số liệu server ${serverId} lỗi: ${(error as Error).message}`);
      }
    }
  }

  async applyRetention(): Promise<void> {
    const cutoff = new Date(Date.now() - this.config.retentionDays * DAY_MS);
    try {
      const deleted = await this.metrics.deleteOlderThan(cutoff);
      if (deleted.metrics + deleted.userUsages > 0) {
        this.logger.log(
          `Retention: xoá ${deleted.metrics} snapshot, ${deleted.userUsages} bản ghi user`,
        );
      }
    } catch (error) {
      this.logger.error(`Retention lỗi: ${(error as Error).message}`);
    }
  }
}
