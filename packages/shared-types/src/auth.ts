import { type PermissionCode } from './permissions';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface CurrentUserRole {
  code: string;
  name: string;
}

export interface CurrentUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: CurrentUserRole;
  /** Permission của role — frontend dùng để ẩn/hiện chức năng (API vẫn tự kiểm tra). */
  permissions: PermissionCode[];
  mustChangePassword: boolean;
  lastLoginAt: string | null;
}

/** Trả về bởi login / refresh / change-password. Refresh token chỉ nằm trong httpOnly cookie. */
export interface AuthSession {
  accessToken: string;
  /** Số giây còn hiệu lực của access token. */
  expiresIn: number;
  user: CurrentUser;
}

/** Ràng buộc mật khẩu dùng chung cho validate phía API và form phía web. */
export const PASSWORD_POLICY = {
  minLength: 12,
  maxLength: 128,
} as const;
