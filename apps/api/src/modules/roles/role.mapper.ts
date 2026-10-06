import { isPermissionCode, type RoleSummary } from '@sms/shared-types';

import { isRoleEditable } from './role-permission.policy';
import { type RoleWithPermissions } from './roles.repository';

export function toRoleSummary(role: RoleWithPermissions): RoleSummary {
  return {
    id: role.id,
    code: role.code,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    isEditable: isRoleEditable(role.code),
    permissionCodes: role.rolePermissions
      .map((rolePermission) => rolePermission.permission.code)
      .filter(isPermissionCode)
      .sort(),
    userCount: role._count.users,
  };
}
