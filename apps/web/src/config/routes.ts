export const ROUTES = {
  login: '/login',
  dashboard: '/dashboard',
  changePassword: '/account/change-password',
} as const;

/** Trang mặc định sau khi đăng nhập. */
export const DEFAULT_AUTHENTICATED_ROUTE = ROUTES.dashboard;
