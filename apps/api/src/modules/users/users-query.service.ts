import { Injectable } from '@nestjs/common';
import { ErrorCode, type PaginatedResult, type UserSummary } from '@sms/shared-types';

import { toSkipTake } from '../../common/dto/pagination-query.dto';
import { DomainException } from '../../common/exceptions/domain.exception';
import { type Prisma } from '../../generated/prisma/client';

import { type ListUsersQueryDto } from './dto/list-users-query.dto';
import { toUserSummary } from './user.mapper';
import { type UserWithRole, UsersRepository } from './users.repository';

@Injectable()
export class UsersQueryService {
  constructor(private readonly users: UsersRepository) {}

  async list(query: ListUsersQueryDto): Promise<PaginatedResult<UserSummary>> {
    const { items, total } = await this.users.findPage({
      where: this.buildWhere(query),
      orderBy: { [query.sortBy]: query.sortOrder },
      ...toSkipTake(query),
    });
    return {
      items: items.map(toUserSummary),
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  async get(userId: string): Promise<UserSummary> {
    return toUserSummary(await this.findOrThrow(userId));
  }

  async findOrThrow(userId: string): Promise<UserWithRole> {
    const user = await this.users.findByIdWithRole(userId);
    if (!user) throw new DomainException(ErrorCode.USER_NOT_FOUND);
    return user;
  }

  private buildWhere(query: ListUsersQueryDto): Prisma.UserWhereInput {
    const where: Prisma.UserWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.roleId) where.roleId = query.roleId;
    if (query.search) {
      const contains = { contains: query.search, mode: 'insensitive' as const };
      where.OR = [{ username: contains }, { fullName: contains }, { email: contains }];
    }
    return where;
  }
}
