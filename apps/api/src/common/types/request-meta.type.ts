/** Thông tin client của request, dùng cho audit log và refresh token. */
export interface RequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
}
