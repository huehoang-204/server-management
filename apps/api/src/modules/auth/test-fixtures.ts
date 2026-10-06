import { UserStatus } from '../../generated/prisma/client';
import { type UserWithRole } from '../users/users.repository';

/** Dữ liệu mẫu dùng chung cho unit test của module auth. */
export function buildUser(overrides: Partial<UserWithRole> = {}): UserWithRole {
  const now = new Date('2026-10-01T00:00:00.000Z');
  return {
    id: 'user-1',
    username: 'alice',
    fullName: 'Alice Nguyen',
    email: 'alice@lab.local',
    passwordHash: 'hash',
    status: UserStatus.ACTIVE,
    roleId: 'role-1',
    mustChangePassword: false,
    lastLoginAt: null,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
    role: {
      id: 'role-1',
      code: 'ADMIN',
      name: 'Admin',
      description: null,
      isSystem: true,
      createdAt: now,
      updatedAt: now,
    },
    ...overrides,
  };
}
