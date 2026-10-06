import { type CurrentUser, type PermissionCode } from '@sms/shared-types';

import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';

import { type UserWithRole } from './users.repository';

/** Không bao giờ đưa passwordHash ra ngoài: chỉ map field được phép. */
export function toCurrentUser(user: UserWithRole, permissions: PermissionCode[]): CurrentUser {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    role: { code: user.role.code, name: user.role.name },
    permissions,
    mustChangePassword: user.mustChangePassword,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
  };
}

export function toAuthenticatedUser(user: UserWithRole): AuthenticatedUser {
  return {
    id: user.id,
    username: user.username,
    roleId: user.roleId,
    roleCode: user.role.code,
    mustChangePassword: user.mustChangePassword,
  };
}
