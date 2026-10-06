'use client';

import { type ServerDetail } from '@sms/shared-types';
import { KeyRound, Upload } from 'lucide-react';
import { useState } from 'react';

import { CopyableField } from '@/components/data-display/copyable-field';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/utils/format-date-time';

import { useGenerateServerKey } from '../hooks/use-server-mutations';

import { UploadKeyDialog } from './upload-key-dialog';

/** Chỉ hiển thị cho người có SERVER_MANAGE với server SSH. */
export function ServerCredentialCard({ server }: { server: ServerDetail }) {
  const generate = useGenerateServerKey(server.id);
  const [confirmGenerate, setConfirmGenerate] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const { credential } = server;

  return (
    <Card>
      <CardHeader>
        <CardTitle>SSH key</CardTitle>
        <CardDescription>
          {credential.configured
            ? `Đã cấu hình${credential.rotatedAt ? ` · cập nhật ${formatDateTime(credential.rotatedAt)}` : ''}`
            : 'Chưa có key — backend chưa kết nối được tới server này.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {credential.publicKey ? (
          <div className="grid gap-2 text-sm">
            <p>
              Thêm public key này vào{' '}
              <code className="text-xs">~{server.sshUsername}/.ssh/authorized_keys</code> trên
              server:
            </p>
            <CopyableField value={credential.publicKey} label="Public key" monospace />
            <p className="text-xs text-muted-foreground">
              Fingerprint: {credential.publicKeyFingerprint}
            </p>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => (credential.configured ? setConfirmGenerate(true) : generate.mutate())}
            disabled={generate.isPending}
          >
            <KeyRound aria-hidden />
            {generate.isPending ? 'Đang sinh…' : 'Sinh key mới'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setUploadOpen(true)}>
            <Upload aria-hidden />
            Tải lên private key
          </Button>
        </div>
      </CardContent>
      <ConfirmDialog
        open={confirmGenerate}
        onOpenChange={setConfirmGenerate}
        title="Thay SSH key?"
        description="Key cũ bị xoá khỏi hệ thống ngay. Backend sẽ không kết nối được cho tới khi bạn cài public key mới lên server."
        confirmLabel="Sinh key mới"
        destructive
        pending={generate.isPending}
        errorMessage={generate.error?.message}
        onConfirm={() => generate.mutate(undefined, { onSuccess: () => setConfirmGenerate(false) })}
      />
      {uploadOpen ? (
        <UploadKeyDialog serverId={server.id} onClose={() => setUploadOpen(false)} />
      ) : null}
    </Card>
  );
}
