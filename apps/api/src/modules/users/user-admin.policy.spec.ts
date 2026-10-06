import { ErrorCode, PermissionCode as P, RoleCode, UserStatus } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';

import {
  assertCanAdministerUser,
  assertCanAssignRole,
  assertCanEditProfile,
  assertKeepsActiveSuperAdmin,
  type PolicyActor,
  resolveStatusTransition,
} from './user-admin.policy';

const admin: PolicyActor = {
  id: 'admin-1',
  roleCode: RoleCode.ADMIN,
  permissions: new Set([P.USER_VIEW, P.USER_DISABLE, P.SERVER_VIEW]),
};
const superAdmin: PolicyActor = {
  id: 'root-1',
  roleCode: RoleCode.SUPER_ADMIN,
  permissions: new Set(Object.values(P)),
};

function expectCode(action: () => unknown, code: ErrorCode): void {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(DomainException);
    expect((error as DomainException).code).toBe(code);
    return;
  }
  throw new Error('Expected DomainException');
}

describe('user-admin.policy', () => {
  describe('assertCanAdministerUser', () => {
    it('chặn thao tác quản trị lên chính mình', () => {
      expectCode(
        () => assertCanAdministerUser(admin, { id: 'admin-1', roleCode: RoleCode.ADMIN }),
        ErrorCode.FORBIDDEN,
      );
    });

    it('ADMIN không tác động được SUPER_ADMIN', () => {
      expectCode(
        () => assertCanAdministerUser(admin, { id: 'root-2', roleCode: RoleCode.SUPER_ADMIN }),
        ErrorCode.FORBIDDEN,
      );
    });

    it('SUPER_ADMIN tác động được SUPER_ADMIN khác', () => {
      expect(() =>
        assertCanAdministerUser(superAdmin, { id: 'root-2', roleCode: RoleCode.SUPER_ADMIN }),
      ).not.toThrow();
    });
  });

  it('assertCanEditProfile: được sửa hồ sơ của chính mình', () => {
    expect(() =>
      assertCanEditProfile(admin, { id: 'admin-1', roleCode: RoleCode.ADMIN }),
    ).not.toThrow();
  });

  describe('assertCanAssignRole', () => {
    it('chỉ SUPER_ADMIN gán được role SUPER_ADMIN', () => {
      expectCode(
        () =>
          assertCanAssignRole(admin, { code: RoleCode.SUPER_ADMIN, permissionCodes: new Set() }),
        ErrorCode.FORBIDDEN,
      );
    });

    it('không gán role có quyền vượt quá quyền người gán', () => {
      expectCode(
        () =>
          assertCanAssignRole(admin, {
            code: 'CUSTOM',
            permissionCodes: new Set([P.USER_VIEW, P.SYSTEM_SETTING]),
          }),
        ErrorCode.FORBIDDEN,
      );
    });

    it('cho gán role có tập quyền nằm trong quyền người gán', () => {
      expect(() =>
        assertCanAssignRole(admin, {
          code: RoleCode.VIEWER,
          permissionCodes: new Set([P.SERVER_VIEW]),
        }),
      ).not.toThrow();
    });
  });

  describe('resolveStatusTransition', () => {
    it.each([
      [UserStatus.ACTIVE, 'disable', UserStatus.DISABLED],
      [UserStatus.DISABLED, 'enable', UserStatus.ACTIVE],
      [UserStatus.ACTIVE, 'archive', UserStatus.ARCHIVED],
      [UserStatus.DISABLED, 'archive', UserStatus.ARCHIVED],
    ] as const)('%s --%s--> %s', (from, action, to) => {
      expect(resolveStatusTransition(from, action)).toBe(to);
    });

    it.each([
      [UserStatus.ACTIVE, 'enable'],
      [UserStatus.DISABLED, 'disable'],
      [UserStatus.ARCHIVED, 'enable'],
      [UserStatus.ARCHIVED, 'archive'],
    ] as const)('từ chối %s --%s', (from, action) => {
      expectCode(() => resolveStatusTransition(from, action), ErrorCode.INVALID_STATE_TRANSITION);
    });
  });

  describe('assertKeepsActiveSuperAdmin', () => {
    const activeRoot = { id: 'root-1', roleCode: RoleCode.SUPER_ADMIN, status: UserStatus.ACTIVE };

    it('chặn khi đó là SUPER_ADMIN đang hoạt động cuối cùng', () => {
      expectCode(
        () => assertKeepsActiveSuperAdmin(activeRoot, 1),
        ErrorCode.INVALID_STATE_TRANSITION,
      );
    });

    it('cho phép khi còn SUPER_ADMIN khác', () => {
      expect(() => assertKeepsActiveSuperAdmin(activeRoot, 2)).not.toThrow();
    });

    it('không áp dụng cho SUPER_ADMIN đã bị khoá', () => {
      expect(() =>
        assertKeepsActiveSuperAdmin({ ...activeRoot, status: UserStatus.DISABLED }, 1),
      ).not.toThrow();
    });
  });
});
