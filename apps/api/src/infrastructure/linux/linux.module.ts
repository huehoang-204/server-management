import { Module } from '@nestjs/common';

import { LINUX_OPERATIONS } from './operations';
import { OperationRegistry } from './operations/operation.registry';

@Module({
  providers: [
    { provide: OperationRegistry, useFactory: () => new OperationRegistry(LINUX_OPERATIONS) },
  ],
  exports: [OperationRegistry],
})
export class LinuxModule {}
