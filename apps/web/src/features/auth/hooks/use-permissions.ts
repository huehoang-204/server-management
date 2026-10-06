import { type PermissionCode } from '@sms/shared-types';

import { useAuthStore } from '@/stores/auth.store';
import { hasAllPermissions } from '@/utils/permissions';

/** true nếu user hiện tại có đủ mọi permission truyền vào. */
export function useHasPermissions(...required: PermissionCode[]): boolean {
  const user = useAuthStore((state) => state.user);
  return hasAllPermissions(user, required);
}
