import { Module } from '@nestjs/common';

import { RealtimeModule } from '../realtime/realtime.module';
import { ServersModule } from '../servers/servers.module';

import { LatestSnapshotStore } from './latest-snapshot.store';
import { MetricsCollectorService } from './metrics-collector.service';
import { MetricsPersistenceService } from './metrics-persistence.service';
import { MetricsQueryService } from './metrics-query.service';
import { MetricsRepository } from './metrics.repository';
import { MonitoringController } from './monitoring.controller';
import { MonitoringScheduler } from './monitoring.scheduler';
import { ServerAvailabilityTracker } from './server-availability.tracker';

@Module({
  imports: [ServersModule, RealtimeModule],
  controllers: [MonitoringController],
  providers: [
    LatestSnapshotStore,
    MetricsRepository,
    MetricsCollectorService,
    MetricsPersistenceService,
    MetricsQueryService,
    MonitoringScheduler,
    ServerAvailabilityTracker,
  ],
})
export class MonitoringModule {}
