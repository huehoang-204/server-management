'use client';

import { useState } from 'react';

import { ErrorAlert } from '@/components/feedback/error-alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useUploadServerKey } from '../hooks/use-server-mutations';

/** Private key chỉ đi một chiều lên server; form không lưu vào state toàn cục hay storage. */
export function UploadKeyDialog({ serverId, onClose }: { serverId: string; onClose: () => void }) {
  const [privateKey, setPrivateKey] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const mutation = useUploadServerKey(serverId);

  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tải lên private key</DialogTitle>
          <DialogDescription>
            Key được mã hoá AES-256-GCM khi lưu và không bao giờ hiển thị lại. Khuyến nghị dùng
            “Sinh key mới” thay vì tải key lên.
          </DialogDescription>
        </DialogHeader>
        {mutation.error ? <ErrorAlert message={mutation.error.message} /> : null}
        <div className="grid gap-2">
          <Label htmlFor="private-key">Private key (OpenSSH/PEM)</Label>
          <textarea
            id="private-key"
            className="min-h-40 rounded-md border bg-transparent p-3 font-mono text-xs"
            spellCheck={false}
            autoComplete="off"
            placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
            value={privateKey}
            onChange={(event) => setPrivateKey(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="passphrase">Passphrase (nếu có)</Label>
          <Input
            id="passphrase"
            type="password"
            autoComplete="off"
            value={passphrase}
            onChange={(event) => setPassphrase(event.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Huỷ
          </Button>
          <Button
            disabled={privateKey.trim().length === 0 || mutation.isPending}
            onClick={() =>
              mutation.mutate(
                { privateKey: privateKey.trim() + '\n', passphrase: passphrase || undefined },
                { onSuccess: onClose },
              )
            }
          >
            {mutation.isPending ? 'Đang lưu…' : 'Lưu key'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
