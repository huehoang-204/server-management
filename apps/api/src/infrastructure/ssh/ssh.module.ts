import { Module } from '@nestjs/common';

import { SshKeyService } from './ssh-key.service';

/** SshConnection được tạo bởi ServerConnectionFactory (không phải provider). */
@Module({
  providers: [SshKeyService],
  exports: [SshKeyService],
})
export class SshModule {}
