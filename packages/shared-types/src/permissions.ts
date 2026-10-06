export const PermissionCode = {
  SERVER_VIEW: 'SERVER_VIEW',
  SERVER_MONITOR: 'SERVER_MONITOR',
  SERVER_MANAGE: 'SERVER_MANAGE',
  SERVER_ACCESS_VIEW: 'SERVER_ACCESS_VIEW',
  USER_VIEW: 'USER_VIEW',
  USER_CREATE: 'USER_CREATE',
  USER_UPDATE: 'USER_UPDATE',
  USER_DISABLE: 'USER_DISABLE',
  ROLE_VIEW: 'ROLE_VIEW',
  PERMISSION_MANAGE: 'PERMISSION_MANAGE',
  CLEANUP_VIEW: 'CLEANUP_VIEW',
  CLEANUP_EXECUTE: 'CLEANUP_EXECUTE',
  ALERT_VIEW: 'ALERT_VIEW',
  ALERT_ACKNOWLEDGE: 'ALERT_ACKNOWLEDGE',
  AUDIT_LOG_VIEW: 'AUDIT_LOG_VIEW',
  SYSTEM_SETTING: 'SYSTEM_SETTING',
} as const;

export type PermissionCode = (typeof PermissionCode)[keyof typeof PermissionCode];

export const PermissionGroup = {
  SERVER: 'SERVER',
  USER: 'USER',
  ACCESS_CONTROL: 'ACCESS_CONTROL',
  MAINTENANCE: 'MAINTENANCE',
  OBSERVABILITY: 'OBSERVABILITY',
  SYSTEM: 'SYSTEM',
} as const;

export type PermissionGroup = (typeof PermissionGroup)[keyof typeof PermissionGroup];

export interface PermissionDefinition {
  code: PermissionCode;
  group: PermissionGroup;
  description: string;
}

/** Danh mục permission — nguồn duy nhất cho seed (backend) và nhãn hiển thị (frontend). */
export const PERMISSION_DEFINITIONS: readonly PermissionDefinition[] = [
  {
    code: PermissionCode.SERVER_VIEW,
    group: PermissionGroup.SERVER,
    description: 'Xem danh sách và thông tin server',
  },
  {
    code: PermissionCode.SERVER_MONITOR,
    group: PermissionGroup.SERVER,
    description: 'Xem số liệu giám sát realtime và lịch sử',
  },
  {
    code: PermissionCode.SERVER_MANAGE,
    group: PermissionGroup.SERVER,
    description: 'Thêm, sửa, ngừng sử dụng server',
  },
  {
    code: PermissionCode.SERVER_ACCESS_VIEW,
    group: PermissionGroup.ACCESS_CONTROL,
    description: 'Xem quyền truy cập server của user',
  },
  {
    code: PermissionCode.USER_VIEW,
    group: PermissionGroup.USER,
    description: 'Xem danh sách user',
  },
  { code: PermissionCode.USER_CREATE, group: PermissionGroup.USER, description: 'Tạo user' },
  {
    code: PermissionCode.USER_UPDATE,
    group: PermissionGroup.USER,
    description: 'Sửa thông tin user, tạo link đặt lại mật khẩu',
  },
  {
    code: PermissionCode.USER_DISABLE,
    group: PermissionGroup.USER,
    description: 'Vô hiệu hoá, kích hoạt lại, lưu trữ user',
  },
  {
    code: PermissionCode.ROLE_VIEW,
    group: PermissionGroup.ACCESS_CONTROL,
    description: 'Xem role và permission',
  },
  {
    code: PermissionCode.PERMISSION_MANAGE,
    group: PermissionGroup.ACCESS_CONTROL,
    description: 'Đổi role của user, gán permission cho role, cấp quyền server',
  },
  {
    code: PermissionCode.CLEANUP_VIEW,
    group: PermissionGroup.MAINTENANCE,
    description: 'Quét và xem dữ liệu có thể dọn dẹp',
  },
  {
    code: PermissionCode.CLEANUP_EXECUTE,
    group: PermissionGroup.MAINTENANCE,
    description: 'Xác nhận và thực thi dọn dẹp',
  },
  {
    code: PermissionCode.ALERT_VIEW,
    group: PermissionGroup.OBSERVABILITY,
    description: 'Xem cảnh báo',
  },
  {
    code: PermissionCode.ALERT_ACKNOWLEDGE,
    group: PermissionGroup.OBSERVABILITY,
    description: 'Xác nhận đã xử lý cảnh báo',
  },
  {
    code: PermissionCode.AUDIT_LOG_VIEW,
    group: PermissionGroup.OBSERVABILITY,
    description: 'Xem lịch sử thao tác',
  },
  {
    code: PermissionCode.SYSTEM_SETTING,
    group: PermissionGroup.SYSTEM,
    description: 'Thay đổi cấu hình hệ thống',
  },
];

export const PERMISSION_GROUP_LABELS: Record<PermissionGroup, string> = {
  SERVER: 'Server',
  USER: 'Người dùng',
  ACCESS_CONTROL: 'Phân quyền',
  MAINTENANCE: 'Bảo trì',
  OBSERVABILITY: 'Cảnh báo & Audit',
  SYSTEM: 'Hệ thống',
};

export function isPermissionCode(value: string): value is PermissionCode {
  return Object.prototype.hasOwnProperty.call(PermissionCode, value);
}
