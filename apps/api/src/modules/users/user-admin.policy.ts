import { ErrorCode, type PermissionCode, RoleCode, UserStatus } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';

export interface PolicyActor {
  id: string;
  roleCode: string;
  permissions: ReadonlySet<PermissionCode>;
}

export interface PolicyTargetUser {
  id: string;
  roleCode: string;
}

export interface PolicyRole {
  code: string;
  permissionCodes: ReadonlySet<PermissionCode>;
}

export type StatusAction = 'disable' | 'enable' | 'archive';

const ALLOWED_TRANSITIONS: Record<StatusAction, { from: UserStatus[]; to: UserStatus }> = {
  disable: { from: [UserStatus.ACTIVE], to: UserStatus.DISABLED },
  enable: { from: [UserStatus.DISABLED], to: UserStatus.ACTIVE },
  archive: { from: [UserStatus.ACTIVE, UserStatus.DISABLED], to: UserStatus.ARCHIVED },
};

function isSuperAdmin(roleCode: string): boolean {
  return roleCode === RoleCode.SUPER_ADMIN;
}

/**
 * Thao tác quản trị (đổi role, khoá, archive, reset mật khẩu) lên user khác:
 * - không tự thao tác lên chính mình (tránh tự khoá / tự nâng quyền)
 * - chỉ SUPER_ADMIN mới tác động được SUPER_ADMIN
 */
export function assertCanAdministerUser(actor: PolicyActor, target: PolicyTargetUser): void {
  if (actor.id === target.id) {
    throw new DomainException(
      ErrorCode.FORBIDDEN,
      'Không thể thực hiện thao tác quản trị lên chính tài khoản của bạn',
    );
  }
  if (isSuperAdmin(target.roleCode) && !isSuperAdmin(actor.roleCode)) {
    throw new DomainException(
      ErrorCode.FORBIDDEN,
      'Chỉ SUPER_ADMIN mới thao tác được với SUPER_ADMIN',
    );
  }
}

/** Sửa thông tin hồ sơ: chính mình thì được; người khác theo luật quản trị. */
export function assertCanEditProfile(actor: PolicyActor, target: PolicyTargetUser): void {
  if (actor.id !== target.id) assertCanAdministerUser(actor, target);
}

/** Không gán role có quyền vượt quá quyền của người gán (chặn leo thang gián tiếp). */
export function assertCanAssignRole(actor: PolicyActor, role: PolicyRole): void {
  if (isSuperAdmin(role.code) && !isSuperAdmin(actor.roleCode)) {
    throw new DomainException(ErrorCode.FORBIDDEN, 'Chỉ SUPER_ADMIN mới gán được role SUPER_ADMIN');
  }
  const exceeding = [...role.permissionCodes].filter((code) => !actor.permissions.has(code));
  if (exceeding.length > 0) {
    throw new DomainException(
      ErrorCode.FORBIDDEN,
      `Role này có quyền mà bạn không có: ${exceeding.sort().join(', ')}`,
    );
  }
}

export function resolveStatusTransition(current: UserStatus, action: StatusAction): UserStatus {
  const transition = ALLOWED_TRANSITIONS[action];
  if (!transition.from.includes(current)) {
    throw new DomainException(
      ErrorCode.INVALID_STATE_TRANSITION,
      `Không thể ${action} user đang ở trạng thái ${current}`,
    );
  }
  return transition.to;
}

/** Thao tác làm giảm số SUPER_ADMIN đang hoạt động không được đưa con số về 0. */
export function assertKeepsActiveSuperAdmin(
  target: PolicyTargetUser & { status: UserStatus },
  activeSuperAdminCount: number,
): void {
  const targetIsActiveSuperAdmin =
    isSuperAdmin(target.roleCode) && target.status === UserStatus.ACTIVE;
  if (targetIsActiveSuperAdmin && activeSuperAdminCount <= 1) {
    throw new DomainException(
      ErrorCode.INVALID_STATE_TRANSITION,
      'Hệ thống phải còn ít nhất một SUPER_ADMIN đang hoạt động',
    );
  }
}
