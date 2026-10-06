export const ROUTES = {
  login: '/login',
  resetPassword: '/reset-password',
  dashboard: '/dashboard',
  changePassword: '/account/change-password',
  adminUsers: '/admin/users',
  adminRoles: '/admin/roles',
} as const;

/** Trang mặc định sau khi đăng nhập. */
export const DEFAULT_AUTHENTICATED_ROUTE = ROUTES.dashboard;
