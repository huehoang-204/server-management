import { PERMISSION_DEFINITIONS, PermissionCode as P, RoleCode } from '@sms/shared-types';

import { type PrismaClient } from '../../src/generated/prisma/client';

const ALL_PERMISSIONS = PERMISSION_DEFINITIONS.map((definition) => definition.code);

/** Bộ quyền mặc định (docs/database/database-design.md §6). */
const DEFAULT_ROLE_PERMISSIONS: Record<RoleCode, readonly P[]> = {
  [RoleCode.SUPER_ADMIN]: ALL_PERMISSIONS,
  [RoleCode.ADMIN]: ALL_PERMISSIONS.filter((code) => code !== P.SYSTEM_SETTING),
  [RoleCode.TECHNICIAN]: [
    P.SERVER_VIEW,
    P.SERVER_MONITOR,
    P.SERVER_MANAGE,
    P.CLEANUP_VIEW,
    P.CLEANUP_EXECUTE,
    P.ALERT_VIEW,
    P.ALERT_ACKNOWLEDGE,
    P.USER_VIEW,
  ],
  [RoleCode.LECTURER]: [
    P.SERVER_VIEW,
    P.SERVER_MONITOR,
    P.USER_VIEW,
    P.SERVER_ACCESS_VIEW,
    P.ALERT_VIEW,
  ],
  [RoleCode.STUDENT]: [P.SERVER_VIEW, P.SERVER_MONITOR],
  [RoleCode.VIEWER]: [P.SERVER_VIEW, P.ALERT_VIEW],
};

/**
 * - SUPER_ADMIN: luôn đồng bộ đủ mọi permission (kể cả permission mới thêm sau này).
 * - Role khác: chỉ gán mặc định khi role chưa có permission nào → chạy lại seed
 *   không ghi đè cấu hình admin đã chỉnh qua giao diện.
 */
export async function seedRolePermissions(prisma: PrismaClient): Promise<void> {
  const permissions = await prisma.permission.findMany({ select: { id: true, code: true } });
  const permissionIdByCode = new Map(
    permissions.map((permission) => [permission.code, permission.id]),
  );

  for (const [roleCode, codes] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
    const role = await prisma.role.findUniqueOrThrow({
      where: { code: roleCode },
      include: { _count: { select: { rolePermissions: true } } },
    });
    const alwaysSync = roleCode === RoleCode.SUPER_ADMIN;
    if (!alwaysSync && role._count.rolePermissions > 0) {
      console.info(`• ${roleCode}: đã có permission — giữ nguyên`);
      continue;
    }
    await prisma.rolePermission.createMany({
      data: codes.map((code) => ({
        roleId: role.id,
        permissionId: permissionIdByCode.get(code) ?? '',
      })),
      skipDuplicates: true,
    });
    console.info(`✓ ${roleCode}: ${codes.length} permission`);
  }
}
