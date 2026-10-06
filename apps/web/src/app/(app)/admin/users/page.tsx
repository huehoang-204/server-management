import { PermissionCode } from '@sms/shared-types';
import type { Metadata } from 'next';

import { UsersPageContent } from '@/features/admin-users/components/users-page-content';
import { RequirePermission } from '@/features/auth/components/require-permission';

export const metadata: Metadata = { title: 'Người dùng' };

export default function AdminUsersPage() {
  return (
    <RequirePermission permissions={[PermissionCode.USER_VIEW]}>
      <UsersPageContent />
    </RequirePermission>
  );
}
