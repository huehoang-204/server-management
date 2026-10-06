import { Module } from '@nestjs/common';

import { AuditLogModule } from '../audit-log/audit-log.module';

import { PermissionsGuard } from './guards/permissions.guard';
import { PermissionCacheService } from './permission-cache.service';
import { PermissionsController } from './permissions.controller';
import { PermissionsRepository } from './permissions.repository';
import { PermissionsService } from './permissions.service';

@Module({
  imports: [AuditLogModule],
  controllers: [PermissionsController],
  providers: [PermissionsRepository, PermissionsService, PermissionCacheService, PermissionsGuard],
  exports: [PermissionCacheService, PermissionsRepository, PermissionsGuard],
})
export class PermissionsModule {}
