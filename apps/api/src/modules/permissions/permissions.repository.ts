import { Injectable } from '@nestjs/common';

import { type Permission } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class PermissionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<Permission[]> {
    return this.prisma.permission.findMany({ orderBy: [{ group: 'asc' }, { code: 'asc' }] });
  }

  findByCodes(codes: readonly string[]): Promise<Permission[]> {
    return this.prisma.permission.findMany({ where: { code: { in: [...codes] } } });
  }

  async findCodesByRoleId(roleId: string): Promise<string[]> {
    const rows = await this.prisma.rolePermission.findMany({
      where: { roleId },
      select: { permission: { select: { code: true } } },
    });
    return rows.map((row) => row.permission.code);
  }
}
