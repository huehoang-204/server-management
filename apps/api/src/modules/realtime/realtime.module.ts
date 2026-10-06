import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { ServersModule } from '../servers/servers.module';
import { UsersRepositoryModule } from '../users/users-repository.module';

import { RealtimeAuthenticator } from './realtime-authenticator.service';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimePublisher } from './realtime.publisher';

/**
 * Nằm ở modules/ (không ở infrastructure/websocket như dự kiến) vì gateway cần xác thực
 * token, tra quyền và data scope server — phụ thuộc các module nghiệp vụ.
 */
@Module({
  imports: [AuthModule, UsersRepositoryModule, PermissionsModule, ServersModule],
  providers: [RealtimeGateway, RealtimeAuthenticator, RealtimePublisher],
  exports: [RealtimePublisher],
})
export class RealtimeModule {}
