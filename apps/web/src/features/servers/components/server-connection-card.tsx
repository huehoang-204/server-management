'use client';

import { PermissionCode, type ServerDetail } from '@sms/shared-types';
import { Activity } from 'lucide-react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { ErrorAlert } from '@/components/feedback/error-alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useHasPermissions } from '@/features/auth/hooks/use-permissions';

import { useResetServerHostKey, useServerHealthCheck } from '../hooks/use-server-mutations';

import { HealthCheckResult } from './health-check-result';
import { InfoList } from './info-list';

export function ServerConnectionCard({
  server,
  editable,
}: {
  server: ServerDetail;
  editable: boolean;
}) {
  const canManage = useHasPermissions(PermissionCode.SERVER_MANAGE) && editable;
  const healthCheck = useServerHealthCheck(server.id);
  const resetHostKey = useResetServerHostKey(server.id);
  const [confirmReset, setConfirmReset] = useState(false);
  const isSsh = server.connectionType === 'SSH';

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle>Kết nối</CardTitle>
        {canManage ? (
          <Button size="sm" onClick={() => healthCheck.mutate()} disabled={healthCheck.isPending}>
            <Activity aria-hidden />
            {healthCheck.isPending ? 'Đang kiểm tra…' : 'Kiểm tra kết nối'}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="grid gap-4">
        <InfoList
          items={[
            { label: 'Kiểu', value: isSsh ? 'SSH' : 'LOCAL (máy chạy backend)' },
            { label: 'Hostname', value: server.hostname },
            { label: 'IP', value: server.ipAddress ?? '—' },
            ...(isSsh
              ? [
                  { label: 'User SSH', value: server.sshUsername ?? '—' },
                  { label: 'Port', value: server.sshPort },
                  {
                    label: 'Host key',
                    value: server.hostKeyFingerprint ? (
                      <code className="text-xs">{server.hostKeyFingerprint}</code>
                    ) : (
                      'Chưa ghi nhận — sẽ lưu ở lần kết nối đầu'
                    ),
                  },
                ]
              : []),
            { label: 'Lỗi liên tiếp', value: server.consecutiveFailures },
          ]}
        />
        {healthCheck.data ? <HealthCheckResult result={healthCheck.data} /> : null}
        {healthCheck.error ? <ErrorAlert message={healthCheck.error.message} /> : null}
        {canManage && isSsh && server.hostKeyFingerprint ? (
          <div>
            <Button variant="outline" size="sm" onClick={() => setConfirmReset(true)}>
              Đặt lại host key
            </Button>
          </div>
        ) : null}
      </CardContent>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Đặt lại host key?"
        description="Chỉ làm khi server vừa cài lại OS hoặc đổi host key có chủ đích. Lần kết nối tiếp theo sẽ tin host key mới mà không hỏi lại."
        confirmLabel="Đặt lại"
        destructive
        pending={resetHostKey.isPending}
        errorMessage={resetHostKey.error?.message}
        onConfirm={() =>
          resetHostKey.mutate(undefined, { onSuccess: () => setConfirmReset(false) })
        }
      />
    </Card>
  );
}
