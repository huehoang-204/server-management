'use client';

import { type RoleSummary, type UserSummary } from '@sms/shared-types';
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
import { Label } from '@/components/ui/label';

import { useChangeUserRole } from '../hooks/use-user-mutations';

import { RoleSelect } from './role-select';

interface ChangeRoleDialogProps {
  user: UserSummary;
  roles: RoleSummary[];
  onClose: () => void;
}

export function ChangeRoleDialog({ user, roles, onClose }: ChangeRoleDialogProps) {
  const [roleId, setRoleId] = useState(user.role.id);
  const mutation = useChangeUserRole();

  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Đổi role</DialogTitle>
          <DialogDescription>
            {user.fullName} ({user.username}) — quyền mới có hiệu lực ngay ở request tiếp theo.
          </DialogDescription>
        </DialogHeader>
        {mutation.error ? <ErrorAlert message={mutation.error.message} /> : null}
        <div className="grid gap-2">
          <Label htmlFor="change-role">Role</Label>
          <RoleSelect id="change-role" roles={roles} value={roleId} onValueChange={setRoleId} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Huỷ
          </Button>
          <Button
            disabled={roleId === user.role.id || mutation.isPending}
            onClick={() =>
              mutation.mutate({ userId: user.id, request: { roleId } }, { onSuccess: onClose })
            }
          >
            {mutation.isPending ? 'Đang lưu…' : 'Đổi role'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
