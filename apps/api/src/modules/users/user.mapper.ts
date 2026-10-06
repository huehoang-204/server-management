import { type UserSummary } from '@sms/shared-types';

import { type UserWithRole } from './users.repository';

/** Không bao giờ đưa passwordHash ra ngoài: chỉ map field được phép. */
export function toUserSummary(user: UserWithRole): UserSummary {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    status: user.status,
    role: { id: user.role.id, code: user.role.code, name: user.role.name },
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
