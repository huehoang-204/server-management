import { type PermissionCode, type RoleSummary } from '@sms/shared-types';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type ApiError } from '@/services/api-error';

import { roleQueryKeys } from '../query-keys';
import { updateRolePermissions } from '../services/roles.api';

interface UpdateRolePermissionsVariables {
  roleId: string;
  permissionCodes: PermissionCode[];
}

export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();
  return useMutation<RoleSummary, ApiError, UpdateRolePermissionsVariables>({
    mutationFn: ({ roleId, permissionCodes }) => updateRolePermissions(roleId, permissionCodes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roleQueryKeys.all }),
  });
}
