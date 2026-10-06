import { PermissionCode } from '@sms/shared-types';
import type { Metadata } from 'next';

import { RequirePermission } from '@/features/auth/components/require-permission';
import { DashboardPageContent } from '@/features/dashboard/components/dashboard-page-content';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <RequirePermission permissions={[PermissionCode.SERVER_VIEW, PermissionCode.SERVER_MONITOR]}>
      <DashboardPageContent />
    </RequirePermission>
  );
}
