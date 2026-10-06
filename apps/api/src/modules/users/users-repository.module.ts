import { Module } from '@nestjs/common';

import { UsersRepository } from './users.repository';

/**
 * Chỉ chứa truy cập dữ liệu User, để AuthModule và UsersModule cùng dùng mà không import vòng
 * (UsersModule → AuthModule → UsersRepositoryModule).
 */
@Module({
  providers: [UsersRepository],
  exports: [UsersRepository],
})
export class UsersRepositoryModule {}
