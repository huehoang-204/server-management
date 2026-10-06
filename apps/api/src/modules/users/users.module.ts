import { Module } from '@nestjs/common';

import { UsersRepository } from './users.repository';

/** Phase 3: chỉ phần truy vấn auth cần. CRUD user (controller/service) bổ sung ở Phase 4. */
@Module({
  providers: [UsersRepository],
  exports: [UsersRepository],
})
export class UsersModule {}
