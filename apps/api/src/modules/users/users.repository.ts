import { Injectable } from '@nestjs/common';

import { type Prisma, type UserStatus } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const WITH_ROLE = { role: true } as const satisfies Prisma.UserInclude;

export type UserWithRole = Prisma.UserGetPayload<{ include: typeof WITH_ROLE }>;

export interface UserListParams {
  where: Prisma.UserWhereInput;
  orderBy: Prisma.UserOrderByWithRelationInput;
  skip: number;
  take: number;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUsernameWithRole(username: string): Promise<UserWithRole | null> {
    return this.prisma.user.findUnique({ where: { username }, include: WITH_ROLE });
  }

  findByIdWithRole(id: string): Promise<UserWithRole | null> {
    return this.prisma.user.findUnique({ where: { id }, include: WITH_ROLE });
  }

  async findPage(params: UserListParams): Promise<{ items: UserWithRole[]; total: number }> {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({ ...params, include: WITH_ROLE }),
      this.prisma.user.count({ where: params.where }),
    ]);
    return { items, total };
  }

  async existsByUsername(username: string): Promise<boolean> {
    return (await this.prisma.user.count({ where: { username } })) > 0;
  }

  async existsByEmail(email: string, excludeUserId?: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { email, ...(excludeUserId ? { id: { not: excludeUserId } } : {}) },
    });
    return count > 0;
  }

  countActiveByRoleCode(roleCode: string): Promise<number> {
    return this.prisma.user.count({ where: { status: 'ACTIVE', role: { code: roleCode } } });
  }

  create(data: Prisma.UserUncheckedCreateInput): Promise<UserWithRole> {
    return this.prisma.user.create({ data, include: WITH_ROLE });
  }

  update(id: string, data: Prisma.UserUncheckedUpdateInput): Promise<UserWithRole> {
    return this.prisma.user.update({ where: { id }, data, include: WITH_ROLE });
  }

  updateStatus(id: string, status: UserStatus, archivedAt: Date | null): Promise<UserWithRole> {
    return this.update(id, { status, archivedAt });
  }

  recordLogin(id: string, loggedInAt: Date): Promise<UserWithRole> {
    return this.update(id, { lastLoginAt: loggedInAt });
  }

  updatePassword(id: string, passwordHash: string): Promise<UserWithRole> {
    return this.update(id, { passwordHash, mustChangePassword: false });
  }
}
