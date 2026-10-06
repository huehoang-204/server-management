import { PermissionCode } from '@sms/shared-types';
import type { Metadata } from 'next';

import { PageHeader } from '@/components/layout/page-header';
import { RequirePermission } from '@/features/auth/components/require-permission';
import { RolesPageContent } from '@/features/permissions/components/roles-page-content';

export const metadata: Metadata = { title: 'Phân quyền' };

export default function RolesPage() {
  return (
    <RequirePermission permissions={[PermissionCode.ROLE_VIEW]}>
      <PageHeader title="Phân quyền" description="Gán permission cho từng role (RBAC)." />
      <RolesPageContent />
    </RequirePermission>
  );
}
