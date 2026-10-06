import {
  type PermissionCode,
  type PermissionDefinition,
  type RoleSummary,
  type UpdateRolePermissionsRequest,
} from '@sms/shared-types';

import { apiRequest } from '@/services/http-client';

export function listRoles(): Promise<RoleSummary[]> {
  return apiRequest<RoleSummary[]>('/roles');
}

export function listPermissionDefinitions(): Promise<PermissionDefinition[]> {
  return apiRequest<PermissionDefinition[]>('/permissions');
}

export function updateRolePermissions(
  roleId: string,
  permissionCodes: PermissionCode[],
): Promise<RoleSummary> {
  const body: UpdateRolePermissionsRequest = { permissionCodes };
  return apiRequest<RoleSummary>(`/roles/${roleId}/permissions`, { method: 'PUT', body });
}
