import { ErrorCode, PermissionCode as P, RoleCode } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';

import {
  evaluateRolePermissionChange,
  type RolePermissionChangeInput,
} from './role-permission.policy';

const baseInput: RolePermissionChangeInput = {
  actorRoleId: 'role-admin',
  actorPermissions: new Set([P.SERVER_VIEW, P.SERVER_MONITOR, P.ALERT_VIEW, P.PERMISSION_MANAGE]),
  role: { id: 'role-viewer', code: RoleCode.VIEWER },
  currentCodes: [P.SERVER_VIEW, P.ALERT_VIEW],
  requestedCodes: [P.SERVER_VIEW, P.SERVER_MONITOR],
};

function errorCodeOf(input: RolePermissionChangeInput): ErrorCode | null {
  try {
    evaluateRolePermissionChange(input);
    return null;
  } catch (error) {
    return (error as DomainException).code;
  }
}

describe('evaluateRolePermissionChange', () => {
  it('trả về danh sách thêm / bớt', () => {
    expect(evaluateRolePermissionChange(baseInput)).toEqual({
      added: [P.SERVER_MONITOR],
      removed: [P.ALERT_VIEW],
    });
  });

  it('không cho sửa role SUPER_ADMIN', () => {
    expect(errorCodeOf({ ...baseInput, role: { id: 'r', code: RoleCode.SUPER_ADMIN } })).toBe(
      ErrorCode.FORBIDDEN,
    );
  });

  it('không cho tự sửa role của chính mình', () => {
    expect(errorCodeOf({ ...baseInput, role: { id: 'role-admin', code: RoleCode.ADMIN } })).toBe(
      ErrorCode.FORBIDDEN,
    );
  });

  it('không cho cấp permission mà người sửa không có', () => {
    expect(errorCodeOf({ ...baseInput, requestedCodes: [P.SERVER_VIEW, P.SYSTEM_SETTING] })).toBe(
      ErrorCode.FORBIDDEN,
    );
  });

  it('được gỡ cả permission mà người sửa không có (giảm quyền luôn an toàn)', () => {
    const result = evaluateRolePermissionChange({
      ...baseInput,
      currentCodes: [P.SERVER_VIEW, P.SYSTEM_SETTING],
      requestedCodes: [P.SERVER_VIEW],
    });
    expect(result.removed).toEqual([P.SYSTEM_SETTING]);
  });
});
