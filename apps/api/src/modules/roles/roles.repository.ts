import { Injectable } from '@nestjs/common';

import { type Prisma, type Role } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const ROLE_DETAILS = {
  rolePermissions: { select: { permission: { select: { code: true } } } },
  _count: { select: { users: true } },
} as const satisfies Prisma.RoleInclude;

export type RoleWithPermissions = Prisma.RoleGetPayload<{ include: typeof ROLE_DETAILS }>;

@Injectable()
export class RolesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAllWithPermissions(): Promise<RoleWithPermissions[]> {
    return this.prisma.role.findMany({ include: ROLE_DETAILS, orderBy: { createdAt: 'asc' } });
  }

  findByIdWithPermissions(id: string): Promise<RoleWithPermissions | null> {
    return this.prisma.role.findUnique({ where: { id }, include: ROLE_DETAILS });
  }

  findById(id: string): Promise<Role | null> {
    return this.prisma.role.findUnique({ where: { id } });
  }

  /** Đặt lại toàn bộ permission của role trong một transaction. */
  async replacePermissions(
    roleId: string,
    permissionIds: string[],
    grantedById: string,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({
        where: { roleId, permissionId: { notIn: permissionIds } },
      }),
      this.prisma.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({ roleId, permissionId, grantedById })),
        skipDuplicates: true,
      }),
    ]);
  }
}
