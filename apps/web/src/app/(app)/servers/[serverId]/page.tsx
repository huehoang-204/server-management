import { PermissionCode } from '@sms/shared-types';
import type { Metadata } from 'next';

import { RequirePermission } from '@/features/auth/components/require-permission';
import { ServerDetailContent } from '@/features/servers/components/server-detail-content';

export const metadata: Metadata = { title: 'Chi tiết server' };

export default async function ServerDetailPage({
  params,
}: {
  params: Promise<{ serverId: string }>;
}) {
  const { serverId } = await params;
  return (
    <RequirePermission permissions={[PermissionCode.SERVER_VIEW]}>
      <ServerDetailContent serverId={serverId} />
    </RequirePermission>
  );
}
