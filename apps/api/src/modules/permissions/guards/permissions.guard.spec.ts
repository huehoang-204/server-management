import { type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode, PermissionCode as P } from '@sms/shared-types';

import {
  ANY_AUTHENTICATED_KEY,
  IS_PUBLIC_KEY,
  REQUIRED_PERMISSIONS_KEY,
  REQUIRED_ROLES_KEY,
} from '../../../common/constants/metadata-keys';
import { type DomainException } from '../../../common/exceptions/domain.exception';
import { type AuthenticatedUser } from '../../../common/types/authenticated-user.type';
import { type AuditLogService } from '../../audit-log/audit-log.service';
import { type PermissionCacheService } from '../permission-cache.service';

import { PermissionsGuard } from './permissions.guard';

class SampleController {
  handle(): void {}
}

const USER: AuthenticatedUser = {
  id: 'user-1',
  username: 'alice',
  roleId: 'role-1',
  roleCode: 'TECHNICIAN',
  mustChangePassword: false,
};

function setup(metadata: Record<string, unknown>, user: AuthenticatedUser | null = USER) {
  const reflector = new Reflector();
  jest
    .spyOn(reflector, 'getAllAndOverride')
    .mockImplementation((key: unknown) => metadata[key as string]);
  const cache = {
    getForRole: jest.fn(async () => new Set([P.SERVER_VIEW, P.SERVER_MONITOR])),
  } as unknown as PermissionCacheService;
  const auditLog = {
    record: jest.fn(async () => undefined),
  } as unknown as jest.Mocked<AuditLogService>;
  const request = {
    user: user ?? undefined,
    method: 'GET',
    path: '/api/sample',
    ip: '10.0.0.1',
    get: () => 'jest',
  };
  const context = {
    getHandler: () => SampleController.prototype.handle,
    getClass: () => SampleController,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { guard: new PermissionsGuard(reflector, cache, auditLog), context, auditLog };
}

async function errorCode(promise: Promise<unknown>): Promise<ErrorCode | null> {
  return promise.then(() => null).catch((error: unknown) => (error as DomainException).code);
}

describe('PermissionsGuard', () => {
  it('cho qua route @Public()', async () => {
    const { guard, context } = setup({ [IS_PUBLIC_KEY]: true }, null);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('deny by default: route không khai báo quyền → FORBIDDEN', async () => {
    const { guard, context } = setup({});
    expect(await errorCode(guard.canActivate(context))).toBe(ErrorCode.FORBIDDEN);
  });

  it('cho qua route @AnyAuthenticated()', async () => {
    const { guard, context } = setup({ [ANY_AUTHENTICATED_KEY]: true });
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('để RolesGuard xử lý route chỉ có @Roles()', async () => {
    const { guard, context } = setup({ [REQUIRED_ROLES_KEY]: ['SUPER_ADMIN'] });
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('đủ permission → cho qua', async () => {
    const { guard, context } = setup({
      [REQUIRED_PERMISSIONS_KEY]: [P.SERVER_VIEW, P.SERVER_MONITOR],
    });
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('thiếu permission → FORBIDDEN và ghi audit ACCESS_DENIED kèm permission thiếu', async () => {
    const { guard, context, auditLog } = setup({
      [REQUIRED_PERMISSIONS_KEY]: [P.SERVER_VIEW, P.USER_CREATE],
    });
    expect(await errorCode(guard.canActivate(context))).toBe(ErrorCode.FORBIDDEN);
    expect(auditLog.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ACCESS_DENIED',
        metadata: expect.objectContaining({ missingPermissions: [P.USER_CREATE] }),
      }),
    );
  });

  it('không có user (JwtAuthGuard chưa chạy) → UNAUTHORIZED, fail closed', async () => {
    const { guard, context } = setup({ [REQUIRED_PERMISSIONS_KEY]: [P.SERVER_VIEW] }, null);
    expect(await errorCode(guard.canActivate(context))).toBe(ErrorCode.UNAUTHORIZED);
  });
});
