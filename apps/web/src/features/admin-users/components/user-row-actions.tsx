'use client';

import { PermissionCode, RoleCode, UserStatus, type UserSummary } from '@sms/shared-types';
import { MoreHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/stores/auth.store';
import { hasAllPermissions } from '@/utils/permissions';

export type UserDialogType = 'edit' | 'role' | 'password' | 'disable' | 'enable' | 'archive';

interface MenuEntry {
  type: UserDialogType;
  label: string;
  visible: boolean;
  destructive?: boolean;
}

/**
 * Ẩn thao tác mà server chắc chắn từ chối (tự thao tác lên mình, ADMIN → SUPER_ADMIN, thiếu quyền).
 * Đây chỉ là UX — API vẫn kiểm tra lại toàn bộ.
 */
export function UserRowActions({
  user,
  onSelect,
}: {
  user: UserSummary;
  onSelect: (type: UserDialogType) => void;
}) {
  const currentUser = useAuthStore((state) => state.user);
  const can = (...permissions: PermissionCode[]) => hasAllPermissions(currentUser, permissions);
  const isSelf = currentUser?.id === user.id;
  const canAdminister =
    !isSelf &&
    (user.role.code !== RoleCode.SUPER_ADMIN || currentUser?.role.code === RoleCode.SUPER_ADMIN);

  const entries: MenuEntry[] = [
    {
      type: 'edit',
      label: 'Sửa thông tin',
      visible: can(PermissionCode.USER_UPDATE) && (isSelf || canAdminister),
    },
    {
      type: 'role',
      label: 'Đổi role',
      visible: canAdminister && can(PermissionCode.PERMISSION_MANAGE, PermissionCode.ROLE_VIEW),
    },
    {
      type: 'password',
      label: 'Tạo link đặt lại mật khẩu',
      visible:
        canAdminister && can(PermissionCode.USER_UPDATE) && user.status === UserStatus.ACTIVE,
    },
    {
      type: 'enable',
      label: 'Mở khoá',
      visible:
        canAdminister && can(PermissionCode.USER_DISABLE) && user.status === UserStatus.DISABLED,
    },
    {
      type: 'disable',
      label: 'Khoá tài khoản',
      visible:
        canAdminister && can(PermissionCode.USER_DISABLE) && user.status === UserStatus.ACTIVE,
      destructive: true,
    },
    {
      type: 'archive',
      label: 'Lưu trữ',
      visible:
        canAdminister && can(PermissionCode.USER_DISABLE) && user.status !== UserStatus.ARCHIVED,
      destructive: true,
    },
  ];
  const visibleEntries = entries.filter((entry) => entry.visible);
  if (visibleEntries.length === 0) return null;

  const firstDestructiveIndex = visibleEntries.findIndex((entry) => entry.destructive);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Thao tác với ${user.username}`}>
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {visibleEntries.map((entry, index) => (
          <div key={entry.type}>
            {index === firstDestructiveIndex && index > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem
              variant={entry.destructive ? 'destructive' : 'default'}
              onSelect={() => onSelect(entry.type)}
            >
              {entry.label}
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
