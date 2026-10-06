'use client';

import { PermissionCode } from '@sms/shared-types';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { FullPageLoader } from '@/components/feedback/full-page-loader';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { serverDetailRoute } from '@/config/routes';
import { useHasPermissions } from '@/features/auth/hooks/use-permissions';
import { useNow } from '@/hooks/use-now';

import { useCreateServer } from '../hooks/use-server-mutations';
import { useServers } from '../hooks/use-servers';

import { ServerCard } from './server-card';
import { ServerFormDialog } from './server-form-dialog';

export function ServersPageContent() {
  const router = useRouter();
  const canManage = useHasPermissions(PermissionCode.SERVER_MANAGE);
  const [showDecommissioned, setShowDecommissioned] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const serversQuery = useServers(showDecommissioned);
  const createMutation = useCreateServer();
  const now = useNow();

  return (
    <>
      <PageHeader
        title="Servers"
        description="Danh sách server và trạng thái kết nối."
        actions={
          canManage ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden />
              Thêm server
            </Button>
          ) : null
        }
      />
      {canManage ? (
        <div className="mb-4 flex items-center gap-2">
          <Checkbox
            id="show-decommissioned"
            checked={showDecommissioned}
            onCheckedChange={(checked) => setShowDecommissioned(checked === true)}
          />
          <Label htmlFor="show-decommissioned" className="font-normal">
            Hiện cả server đã ngừng sử dụng
          </Label>
        </div>
      ) : null}

      {serversQuery.isPending ? (
        <FullPageLoader />
      ) : serversQuery.isError ? (
        <ErrorState
          message={serversQuery.error.message}
          onRetry={() => void serversQuery.refetch()}
        />
      ) : serversQuery.data.length === 0 ? (
        <EmptyState
          title="Chưa có server"
          description={
            canManage
              ? 'Thêm server đầu tiên để bắt đầu giám sát.'
              : 'Bạn chưa được cấp quyền truy cập server nào.'
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {serversQuery.data.map((server) => (
            <ServerCard key={server.id} server={server} now={now} />
          ))}
        </div>
      )}

      {createOpen ? (
        <ServerFormDialog
          pending={createMutation.isPending}
          error={createMutation.error}
          onClose={() => {
            createMutation.reset();
            setCreateOpen(false);
          }}
          onSubmit={(request, setFieldErrors) =>
            createMutation.mutate(request, {
              onSuccess: (server) => router.push(serverDetailRoute(server.id)),
              onError: setFieldErrors,
            })
          }
        />
      ) : null}
    </>
  );
}
