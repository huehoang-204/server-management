import { PermissionCode } from '@sms/shared-types';
import { LayoutDashboard, type LucideIcon, Server, ShieldCheck, Users } from 'lucide-react';

import { ROUTES } from './routes';

export interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Ẩn mục nếu user thiếu permission. Không khai báo = mọi user đã đăng nhập. */
  requiredPermissions?: readonly PermissionCode[];
}

/** Các mục Servers, Monitoring, Cleanup, Alerts, Audit Logs... thêm ở phase tương ứng. */
export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { label: 'Dashboard', href: ROUTES.dashboard, icon: LayoutDashboard },
  {
    label: 'Servers',
    href: ROUTES.servers,
    icon: Server,
    requiredPermissions: [PermissionCode.SERVER_VIEW],
  },
  {
    label: 'Người dùng',
    href: ROUTES.adminUsers,
    icon: Users,
    requiredPermissions: [PermissionCode.USER_VIEW],
  },
  {
    label: 'Phân quyền',
    href: ROUTES.adminRoles,
    icon: ShieldCheck,
    requiredPermissions: [PermissionCode.ROLE_VIEW],
  },
];
