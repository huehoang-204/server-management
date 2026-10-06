import { Injectable } from '@nestjs/common';
import { isPermissionCode, type PermissionCode } from '@sms/shared-types';

import { PermissionsRepository } from './permissions.repository';

/** Lưới an toàn nếu có thay đổi permission ngoài API (sửa DB tay, seed). */
const CACHE_TTL_MS = 5 * 60_000;

interface CacheEntry {
  permissions: ReadonlySet<PermissionCode>;
  loadedAt: number;
}

/**
 * Permission theo role, giữ trong memory (1 instance API — xem deployment.md).
 * RolesService gọi invalidate() ngay khi đổi permission → thu hồi quyền có hiệu lực tức thì.
 */
@Injectable()
export class PermissionCacheService {
  private readonly entries = new Map<string, CacheEntry>();

  constructor(private readonly repository: PermissionsRepository) {}

  async getForRole(roleId: string): Promise<ReadonlySet<PermissionCode>> {
    const cached = this.entries.get(roleId);
    if (cached && Date.now() - cached.loadedAt < CACHE_TTL_MS) return cached.permissions;

    const codes = await this.repository.findCodesByRoleId(roleId);
    const permissions = new Set(codes.filter(isPermissionCode));
    this.entries.set(roleId, { permissions, loadedAt: Date.now() });
    return permissions;
  }

  async listForRole(roleId: string): Promise<PermissionCode[]> {
    return [...(await this.getForRole(roleId))].sort();
  }

  invalidate(roleId: string): void {
    this.entries.delete(roleId);
  }
}
