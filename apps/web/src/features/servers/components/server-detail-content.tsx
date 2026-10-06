'use client';

import { PermissionCode, ServerStatus } from '@sms/shared-types';
import { ArrowLeft, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { ErrorState } from '@/components/feedback/error-state';
import { FullPageLoader } from '@/components/feedback/full-page-loader';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useHasPermissions } from '@/features/auth/hooks/use-permissions';
import { useNow } from '@/hooks/use-now';

import { useDecommissionServer, useUpdateServer } from '../hooks/use-server-mutations';
import { useServer } from '../hooks/use-servers';

import { ServerConnectionCard } from './server-connection-card';
import { ServerCredentialCard } from './server-credential-card';
import { ServerFormDialog } from './server-form-dialog';
import { ServerOverviewCard } from './server-overview-card';
import { ServerStatusBadge } from './server-status-badge';

export function ServerDetailContent({ serverId }: { serverId: string }) {
  const canManage = useHasPermissions(PermissionCode.SERVER_MANAGE);
  const serverQuery = useServer(serverId);
  const updateMutation = useUpdateServer(serverId);
  const decommissionMutation = useDecommissionServer(serverId);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDecommission, setConfirmDecommission] = useState(false);
  const now = useNow();

  if (serverQuery.isPending) return <FullPageLoader />;
  if (serverQuery.isError) {
    return (
      <ErrorState message={serverQuery.error.message} onRetry={() => void serverQuery.refetch()} />
    );
  }

  const server = serverQuery.data;
  const isActive = server.status !== ServerStatus.DECOMMISSIONED;
  const editable = canManage && isActive;

  return (
    <>
      <Link
        href={ROUTES.servers}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Servers
      </Link>
      <PageHeader
        title={server.name}
        description={`${server.ipAddress ?? server.hostname} · ${server.connectionType}`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <ServerStatusBadge status={server.status} />
            {editable ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  <Pencil aria-hidden />
                  Sửa
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmDecommission(true)}
                >
                  Ngừng sử dụng
                </Button>
              </>
            ) : null}
          </div>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ServerOverviewCard server={server} now={now} />
        <div className="grid content-start gap-6">
          <ServerConnectionCard server={server} editable={editable} />
          {editable && server.connectionType === 'SSH' ? (
            <ServerCredentialCard server={server} />
          ) : null}
        </div>
      </div>

      {editOpen ? (
        <ServerFormDialog
          server={server}
          pending={updateMutation.isPending}
          error={updateMutation.error}
          onClose={() => {
            updateMutation.reset();
            setEditOpen(false);
          }}
          onSubmit={({ connectionType: _connectionType, ...request }, setFieldErrors) =>
            updateMutation.mutate(request, {
              onSuccess: () => setEditOpen(false),
              onError: setFieldErrors,
            })
          }
        />
      ) : null}
      <ConfirmDialog
        open={confirmDecommission}
        onOpenChange={setConfirmDecommission}
        title={`Ngừng sử dụng ${server.name}?`}
        description="Tắt giám sát và xoá SSH key khỏi hệ thống. Lịch sử vẫn được giữ. Không thao tác gì trên chính server. Không thể hoàn tác."
        confirmLabel="Ngừng sử dụng"
        destructive
        pending={decommissionMutation.isPending}
        errorMessage={decommissionMutation.error?.message}
        onConfirm={() =>
          decommissionMutation.mutate(undefined, { onSuccess: () => setConfirmDecommission(false) })
        }
      />
    </>
  );
}
