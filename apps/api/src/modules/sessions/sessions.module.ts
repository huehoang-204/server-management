import { Module } from '@nestjs/common';

import { SessionTrackerService } from './session-tracker.service';
import { SessionsRepository } from './sessions.repository';

/** Lắng nghe MetricsCollectedEvent — không import MonitoringModule (phụ thuộc một chiều qua event). */
@Module({
  providers: [SessionsRepository, SessionTrackerService],
})
export class SessionsModule {}
