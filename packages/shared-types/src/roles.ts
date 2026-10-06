import { type PermissionCode } from './permissions';

/** Role hệ thống được seed sẵn. */
export const RoleCode = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  TECHNICIAN: 'TECHNICIAN',
  LECTURER: 'LECTURER',
  STUDENT: 'STUDENT',
  VIEWER: 'VIEWER',
} as const;

export type RoleCode = (typeof RoleCode)[keyof typeof RoleCode];

export interface RoleSummary {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  /** SUPER_ADMIN luôn có toàn bộ permission, không chỉnh được. */
  isEditable: boolean;
  permissionCodes: PermissionCode[];
  userCount: number;
}

export interface UpdateRolePermissionsRequest {
  permissionCodes: PermissionCode[];
}
