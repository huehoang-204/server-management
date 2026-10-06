/** Role hệ thống được seed sẵn. Danh sách permission theo role thêm ở Phase 4. */
export const RoleCode = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  TECHNICIAN: 'TECHNICIAN',
  LECTURER: 'LECTURER',
  STUDENT: 'STUDENT',
  VIEWER: 'VIEWER',
} as const;

export type RoleCode = (typeof RoleCode)[keyof typeof RoleCode];
