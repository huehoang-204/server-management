import { Injectable } from '@nestjs/common';

import { type Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const WITH_ROLE = { role: true } as const satisfies Prisma.UserInclude;

export type UserWithRole = Prisma.UserGetPayload<{ include: typeof WITH_ROLE }>;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUsernameWithRole(username: string): Promise<UserWithRole | null> {
    return this.prisma.user.findUnique({ where: { username }, include: WITH_ROLE });
  }

  findByIdWithRole(id: string): Promise<UserWithRole | null> {
    return this.prisma.user.findUnique({ where: { id }, include: WITH_ROLE });
  }

  async recordLogin(id: string, loggedInAt: Date): Promise<UserWithRole> {
    return this.prisma.user.update({
      where: { id },
      data: { lastLoginAt: loggedInAt },
      include: WITH_ROLE,
    });
  }

  async updatePassword(id: string, passwordHash: string): Promise<UserWithRole> {
    return this.prisma.user.update({
      where: { id },
      data: { passwordHash, mustChangePassword: false },
      include: WITH_ROLE,
    });
  }
}
