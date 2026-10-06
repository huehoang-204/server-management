import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';

import { monitoringConfig } from '../../config/monitoring.config';
import { ServersQueryService } from '../servers/servers-query.service';

import { MetricsCollectorService } from './metrics-collector.service';
import { MetricsPersistenceService } from './metrics-persistence.service';

const RETENTION_INTERVAL_MS = 6 * 60 * 60_000;

/**
 * Nhịp giám sát: mỗi SERVER_MONITOR_INTERVAL thu thập mọi server đang bật giám sát (song song),
 * mỗi METRIC_PERSIST_INTERVAL ghi DB, mỗi 6 giờ dọn dữ liệu cũ. Server còn đang thu thập từ
 * lượt trước (chậm) thì bỏ qua lượt này — không xếp hàng lệnh.
 */
@Injectable()
export class MonitoringScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(MonitoringScheduler.name);
  private readonly inFlight = new Set<string>();
  private readonly monitoredServerIds = new Set<string>();
  private timers: NodeJS.Timeout[] = [];

  constructor(
    private readonly serversQuery: ServersQueryService,
    private readonly collector: MetricsCollectorService,
    private readonly persistence: MetricsPersistenceService,
    @Inject(monitoringConfig.KEY) private readonly config: ConfigType<typeof monitoringConfig>,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.config.enabled) {
      this.logger.warn('MONITORING_ENABLED=false — không thu thập số liệu');
      return;
    }
    this.logger.log(
      `Giám sát mỗi ${this.config.intervalMs} ms, ghi DB mỗi ${this.config.persistIntervalMs} ms`,
    );
    this.timers = [
      setInterval(() => void this.tick(), this.config.intervalMs),
      setInterval(() => void this.persistence.persistLatest(), this.config.persistIntervalMs),
      setInterval(() => void this.persistence.applyRetention(), RETENTION_INTERVAL_MS),
    ];
    void this.tick();
  }

  onApplicationShutdown(): void {
    this.timers.forEach(clearInterval);
  }

  private async tick(): Promise<void> {
    let servers: Awaited<ReturnType<ServersQueryService['listMonitored']>>;
    try {
      servers = await this.serversQuery.listMonitored();
    } catch (error) {
      this.logger.error(`Không đọc được danh sách server: ${(error as Error).message}`);
      return;
    }
    this.forgetRemovedServers(new Set(servers.map((server) => server.id)));
    for (const server of servers) {
      if (this.inFlight.has(server.id)) continue;
      this.inFlight.add(server.id);
      this.monitoredServerIds.add(server.id);
      this.collector
        .collect(server)
        .catch((error: unknown) =>
          this.logger.error(`Thu thập ${server.name} lỗi: ${(error as Error).message}`),
        )
        .finally(() => this.inFlight.delete(server.id));
    }
  }

  /** Server bị tắt giám sát / ngừng sử dụng → bỏ số liệu cũ khỏi bộ nhớ. */
  private forgetRemovedServers(currentIds: Set<string>): void {
    for (const serverId of this.monitoredServerIds) {
      if (currentIds.has(serverId)) continue;
      this.monitoredServerIds.delete(serverId);
      this.collector.forget(serverId);
    }
  }
}
