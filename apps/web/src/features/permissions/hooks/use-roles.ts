import { useQuery } from '@tanstack/react-query';

import { permissionQueryKeys, roleQueryKeys } from '../query-keys';
import { listPermissionDefinitions, listRoles } from '../services/roles.api';

export function useRoles(options: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: roleQueryKeys.list(), queryFn: listRoles, enabled: options.enabled });
}

export function usePermissionDefinitions() {
  return useQuery({
    queryKey: permissionQueryKeys.definitions,
    queryFn: listPermissionDefinitions,
    // Danh mục permission gần như không đổi trong một phiên làm việc.
    staleTime: 10 * 60_000,
  });
}
