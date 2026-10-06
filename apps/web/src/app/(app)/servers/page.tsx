import { PermissionCode } from '@sms/shared-types';
import type { Metadata } from 'next';

import { RequirePermission } from '@/features/auth/components/require-permission';
import { ServersPageContent } from '@/features/servers/components/servers-page-content';

export const metadata: Metadata = { title: 'Servers' };

export default function ServersPage() {
  return (
    <RequirePermission permissions={[PermissionCode.SERVER_VIEW]}>
      <ServersPageContent />
    </RequirePermission>
  );
}
