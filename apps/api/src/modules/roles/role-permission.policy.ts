import { ErrorCode, type PermissionCode, RoleCode } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';

export interface RolePermissionChangeInput {
  actorRoleId: string;
  actorPermissions: ReadonlySet<PermissionCode>;
  role: { id: string; code: string };
  currentCodes: readonly PermissionCode[];
  requestedCodes: readonly PermissionCode[];
}

export interface RolePermissionDiff {
  added: PermissionCode[];
  removed: PermissionCode[];
}

export function isRoleEditable(roleCode: string): boolean {
  return roleCode !== RoleCode.SUPER_ADMIN;
}

/**
 * Chống leo thang quyền khi sửa permission của role:
 * - SUPER_ADMIN luôn có toàn bộ quyền, không sửa được.
 * - Không ai tự sửa role của chính mình (tránh tự cấp hoặc tự khoá).
 * - Chỉ được cấp thêm permission mà bản thân đang có.
 */
export function evaluateRolePermissionChange(input: RolePermissionChangeInput): RolePermissionDiff {
  if (!isRoleEditable(input.role.code)) {
    throw new DomainException(ErrorCode.FORBIDDEN, 'Role SUPER_ADMIN luôn có toàn bộ quyền');
  }
  if (input.role.id === input.actorRoleId) {
    throw new DomainException(
      ErrorCode.FORBIDDEN,
      'Không thể tự sửa quyền của role mình đang dùng',
    );
  }

  const current = new Set(input.currentCodes);
  const requested = new Set(input.requestedCodes);
  const added = [...requested].filter((code) => !current.has(code)).sort();
  const removed = [...current].filter((code) => !requested.has(code)).sort();

  const notHeld = added.filter((code) => !input.actorPermissions.has(code));
  if (notHeld.length > 0) {
    throw new DomainException(
      ErrorCode.FORBIDDEN,
      `Không thể cấp quyền mà bạn không có: ${notHeld.join(', ')}`,
    );
  }
  return { added, removed };
}
