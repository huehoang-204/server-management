export const UserStatus = {
  ACTIVE: 'ACTIVE',
  DISABLED: 'DISABLED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export interface UserRoleRef {
  id: string;
  code: string;
  name: string;
}

export interface UserSummary {
  id: string;
  username: string;
  fullName: string;
  email: string;
  status: UserStatus;
  role: UserRoleRef;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const USER_SORT_FIELDS = ['createdAt', 'username', 'fullName', 'lastLoginAt'] as const;
export type UserSortField = (typeof USER_SORT_FIELDS)[number];
export type SortOrder = 'asc' | 'desc';

export interface ListUsersQuery {
  page?: number;
  limit?: number;
  /** Tìm theo username, họ tên, email. */
  search?: string;
  status?: UserStatus;
  roleId?: string;
  sortBy?: UserSortField;
  sortOrder?: SortOrder;
}

/** Username: chữ thường, số, dấu chấm, gạch dưới, gạch ngang; 3–64 ký tự. */
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,63}$/;

export interface CreateUserRequest {
  username: string;
  fullName: string;
  email: string;
  roleId: string;
}

export interface UpdateUserRequest {
  fullName?: string;
  email?: string;
}

export interface ChangeUserRoleRequest {
  roleId: string;
}

/** Link đặt mật khẩu dùng một lần — chỉ hiển thị cho admin đúng một lần. */
export interface PasswordSetupLink {
  url: string;
  expiresAt: string;
}

export interface CreateUserResult {
  user: UserSummary;
  passwordSetup: PasswordSetupLink;
}

export interface ConfirmPasswordResetRequest {
  token: string;
  newPassword: string;
}
