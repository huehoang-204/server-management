/** User đã xác thực, được JwtAuthGuard gắn vào request.user. */
export interface AuthenticatedUser {
  id: string;
  username: string;
  roleId: string;
  roleCode: string;
  mustChangePassword: boolean;
}
