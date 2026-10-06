'use client';

import {
  PERMISSION_GROUP_LABELS,
  PermissionCode,
  type PermissionDefinition,
  type PermissionGroup,
  type RoleSummary,
} from '@sms/shared-types';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/stores/auth.store';

import { useUpdateRolePermissions } from '../hooks/use-update-role-permissions';

import { PermissionChangeSummary } from './permission-change-summary';
import { PermissionGroupFieldset } from './permission-group-fieldset';

interface RolePermissionsEditorProps {
  role: RoleSummary;
  definitions: PermissionDefinition[];
}

function groupDefinitions(definitions: PermissionDefinition[]) {
  const groups = new Map<PermissionGroup, PermissionDefinition[]>();
  for (const definition of definitions) {
    groups.set(definition.group, [...(groups.get(definition.group) ?? []), definition]);
  }
  return [...groups.entries()];
}

/** Dùng `key={role.id}` ở component cha để reset lựa chọn khi đổi role. */
export function RolePermissionsEditor({ role, definitions }: RolePermissionsEditorProps) {
  const currentUser = useAuthStore((state) => state.user);
  const actorPermissions = useMemo(
    () => new Set(currentUser?.permissions ?? []),
    [currentUser?.permissions],
  );
  const [selected, setSelected] = useState<Set<PermissionCode>>(
    () => new Set(role.permissionCodes),
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const mutation = useUpdateRolePermissions();

  const readOnlyReason = !role.isEditable
    ? 'Role SUPER_ADMIN luôn có toàn bộ quyền.'
    : currentUser?.role.code === role.code
      ? 'Không thể sửa quyền của role bạn đang dùng.'
      : !actorPermissions.has(PermissionCode.PERMISSION_MANAGE)
        ? 'Bạn chỉ có quyền xem.'
        : null;

  const original = new Set(role.permissionCodes);
  const added = [...selected].filter((code) => !original.has(code)).sort();
  const removed = [...original].filter((code) => !selected.has(code)).sort();
  const isDirty = added.length > 0 || removed.length > 0;

  // Không cho tick thêm quyền mà bản thân không có (API cũng chặn).
  const isLocked = (code: PermissionCode) =>
    readOnlyReason !== null ||
    mutation.isPending ||
    (!selected.has(code) && !actorPermissions.has(code));

  const toggle = (code: PermissionCode, checked: boolean) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(code);
      else next.delete(code);
      return next;
    });

  const save = () =>
    mutation.mutate(
      { roleId: role.id, permissionCodes: [...selected] },
      { onSuccess: () => setConfirmOpen(false) },
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{role.name}</CardTitle>
        <CardDescription>{readOnlyReason ?? role.description ?? role.code}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div className="grid gap-6 md:grid-cols-2">
          {groupDefinitions(definitions).map(([group, groupDefinitionsList]) => (
            <PermissionGroupFieldset
              key={group}
              legend={PERMISSION_GROUP_LABELS[group]}
              definitions={groupDefinitionsList}
              selected={selected}
              isLocked={isLocked}
              onToggle={toggle}
            />
          ))}
        </div>
        {readOnlyReason ? null : (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="outline"
              disabled={!isDirty || mutation.isPending}
              onClick={() => setSelected(new Set(role.permissionCodes))}
            >
              Hoàn tác
            </Button>
            <Button disabled={!isDirty || mutation.isPending} onClick={() => setConfirmOpen(true)}>
              Lưu thay đổi
            </Button>
          </div>
        )}
      </CardContent>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Cập nhật quyền của ${role.name}?`}
        description={
          <PermissionChangeSummary added={added} removed={removed} userCount={role.userCount} />
        }
        confirmLabel="Cập nhật"
        pending={mutation.isPending}
        errorMessage={mutation.error?.message}
        onConfirm={save}
      />
    </Card>
  );
}
