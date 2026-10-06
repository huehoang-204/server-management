import { Injectable } from '@nestjs/common';
import {
  type ActiveUsersSnapshot,
  type MetricHistory,
  type MetricRange,
  type ServerMetricSnapshot,
} from '@sms/shared-types';

import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { ServersQueryService } from '../servers/servers-query.service';

import { LatestSnapshotStore } from './latest-snapshot.store';
import { MetricsRepository } from './metrics.repository';

/** Độ dài khoảng + kích thước bucket → ~60–100 điểm mỗi biểu đồ. */
const RANGE_CONFIG: Record<MetricRange, { durationSeconds: number; bucketSeconds: number }> = {
  '1h': { durationSeconds: 3_600, bucketSeconds: 60 },
  '6h': { durationSeconds: 6 * 3_600, bucketSeconds: 5 * 60 },
  '24h': { durationSeconds: 24 * 3_600, bucketSeconds: 15 * 60 },
  '7d': { durationSeconds: 7 * 24 * 3_600, bucketSeconds: 2 * 3_600 },
};

const round1 = (value: number) => Math.round(value * 10) / 10;

@Injectable()
export class MetricsQueryService {
  constructor(
    private readonly serversQuery: ServersQueryService,
    private readonly latestStore: LatestSnapshotStore,
    private readonly metrics: MetricsRepository,
  ) {}

  async latest(actor: AuthenticatedUser, serverId: string): Promise<ServerMetricSnapshot | null> {
    await this.serversQuery.get(actor, serverId);
    return this.latestStore.get(serverId)?.snapshot ?? null;
  }

  async activeUsers(
    actor: AuthenticatedUser,
    serverId: string,
  ): Promise<ActiveUsersSnapshot | null> {
    await this.serversQuery.get(actor, serverId);
    const sample = this.latestStore.get(serverId);
    return sample
      ? { serverId, collectedAt: sample.snapshot.collectedAt, users: sample.activeUsers }
      : null;
  }

  async history(
    actor: AuthenticatedUser,
    serverId: string,
    range: MetricRange,
  ): Promise<MetricHistory> {
    await this.serversQuery.get(actor, serverId);
    const { durationSeconds, bucketSeconds } = RANGE_CONFIG[range];
    const rows = await this.metrics.findHistory(
      serverId,
      new Date(Date.now() - durationSeconds * 1000),
      bucketSeconds,
    );
    return {
      serverId,
      range,
      bucketSeconds,
      points: rows.map((row) => ({
        timestamp: row.bucket.toISOString(),
        cpuPercent: round1(row.cpu),
        memoryPercent: round1(row.memory),
        load1: Math.round(row.load1 * 100) / 100,
        rxBytesPerSec: Math.round(row.rx),
        txBytesPerSec: Math.round(row.tx),
        gpuUtilizationPercent: row.gpu_util === null ? null : round1(row.gpu_util),
        gpuMemoryPercent: row.gpu_memory === null ? null : round1(row.gpu_memory),
      })),
    };
  }
}
