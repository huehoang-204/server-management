import { Module } from '@nestjs/common';

import { LinuxModule } from '../linux/linux.module';

import { ServerConnectionFactory } from './server-connection.factory';
import { ServerConnectionPool } from './server-connection.pool';

@Module({
  imports: [LinuxModule],
  providers: [ServerConnectionFactory, ServerConnectionPool],
  exports: [ServerConnectionPool],
})
export class ServerConnectionModule {}
