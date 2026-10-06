export const ROUTES = {
  login: '/login',
  resetPassword: '/reset-password',
  dashboard: '/dashboard',
  changePassword: '/account/change-password',
  servers: '/servers',
  adminUsers: '/admin/users',
  adminRoles: '/admin/roles',
} as const;

export function serverDetailRoute(serverId: string): string {
  return `${ROUTES.servers}/${serverId}`;
}

/** Trang mặc định sau khi đăng nhập. */
export const DEFAULT_AUTHENTICATED_ROUTE = ROUTES.dashboard;
