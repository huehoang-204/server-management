import { Module } from '@nestjs/common';

import { CryptoModule } from '../../infrastructure/crypto/crypto.module';
import { ServerConnectionModule } from '../../infrastructure/server-connection/server-connection.module';
import { SshModule } from '../../infrastructure/ssh/ssh.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { PermissionsModule } from '../permissions/permissions.module';

import { ServerAdministrationService } from './server-administration.service';
import { ServerCredentialService } from './server-credential.service';
import { ServerHealthService } from './server-health.service';
import { ServerStatusService } from './server-status.service';
import { ServersQueryService } from './servers-query.service';
import { ServersController } from './servers.controller';
import { ServersRepository } from './servers.repository';

@Module({
  imports: [CryptoModule, SshModule, ServerConnectionModule, AuditLogModule, PermissionsModule],
  controllers: [ServersController],
  providers: [
    ServersRepository,
    ServersQueryService,
    ServerAdministrationService,
    ServerCredentialService,
    ServerHealthService,
    ServerStatusService,
  ],
  exports: [
    ServersQueryService,
    ServerCredentialService,
    ServerStatusService,
    ServerConnectionModule,
  ],
})
export class ServersModule {}
