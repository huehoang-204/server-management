import { Module } from '@nestjs/common';

import { AuditLogModule } from '../audit-log/audit-log.module';
import { AuthModule } from '../auth/auth.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { RolesModule } from '../roles/roles.module';

import { UserAdministrationService } from './user-administration.service';
import { UsersQueryService } from './users-query.service';
import { UsersRepositoryModule } from './users-repository.module';
import { UsersController } from './users.controller';

@Module({
  imports: [UsersRepositoryModule, AuthModule, RolesModule, PermissionsModule, AuditLogModule],
  controllers: [UsersController],
  providers: [UsersQueryService, UserAdministrationService],
})
export class UsersModule {}
