import { Module } from '@nestjs/common';

import { AuditLogRepository } from './audit-log.repository';
import { AuditLogService } from './audit-log.service';

/** Phase 3: ghi log. API truy vấn + UI bổ sung ở Phase 10. */
@Module({
  providers: [AuditLogRepository, AuditLogService],
  exports: [AuditLogService],
})
export class AuditLogModule {}
