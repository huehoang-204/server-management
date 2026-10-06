/** Rate limit (theo IP) cho endpoint nhạy cảm. Mặc định toàn API cấu hình trong AppModule. */
export const AUTH_THROTTLE = {
  login: { default: { limit: 5, ttl: 60_000 } },
  refresh: { default: { limit: 30, ttl: 60_000 } },
  changePassword: { default: { limit: 5, ttl: 60_000 } },
  passwordResetConfirm: { default: { limit: 5, ttl: 60_000 } },
} as const;

/** Cookie chỉ gửi kèm request tới /api/auth/* — không lộ ra các API khác. */
export const REFRESH_TOKEN_COOKIE = {
  name: 'sms_refresh_token',
  path: '/api/auth',
} as const;

/**
 * Refresh token vừa bị xoay trong khoảng này mà được gửi lại → coi là request song song
 * (2 tab cùng refresh), trả 401 nhưng KHÔNG thu hồi cả family.
 * Ngoài khoảng này → coi là token bị đánh cắp, thu hồi toàn bộ family.
 */
export const REFRESH_TOKEN_REUSE_GRACE_MS = 10_000;

export const REFRESH_TOKEN_BYTES = 48;
export const PASSWORD_RESET_TOKEN_BYTES = 32;

/** Trang frontend nhận token qua URL fragment (#) — fragment không gửi lên server/không vào log Nginx. */
export const PASSWORD_RESET_PAGE_PATH = '/reset-password';
