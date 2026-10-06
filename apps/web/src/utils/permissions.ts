import { type CurrentUser, type PermissionCode } from '@sms/shared-types';

/** Chỉ dùng để ẩn/hiện UI — API luôn tự kiểm tra quyền. */
export function hasAllPermissions(
  user: CurrentUser | null,
  required: readonly PermissionCode[],
): boolean {
  if (!user) return false;
  return required.every((permission) => user.permissions.includes(permission));
}
