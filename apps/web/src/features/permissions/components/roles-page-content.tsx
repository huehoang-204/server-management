'use client';

import { useState } from 'react';

import { ErrorState } from '@/components/feedback/error-state';
import { FullPageLoader } from '@/components/feedback/full-page-loader';

import { usePermissionDefinitions, useRoles } from '../hooks/use-roles';

import { RoleList } from './role-list';
import { RolePermissionsEditor } from './role-permissions-editor';

export function RolesPageContent() {
  const rolesQuery = useRoles();
  const definitionsQuery = usePermissionDefinitions();
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);

  if (rolesQuery.isPending || definitionsQuery.isPending) return <FullPageLoader />;
  if (rolesQuery.isError || definitionsQuery.isError) {
    return (
      <ErrorState
        message={(rolesQuery.error ?? definitionsQuery.error)?.message}
        onRetry={() => {
          void rolesQuery.refetch();
          void definitionsQuery.refetch();
        }}
      />
    );
  }

  const roles = rolesQuery.data;
  const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? roles[0] ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <RoleList
        roles={roles}
        selectedRoleId={selectedRole?.id ?? null}
        onSelect={setSelectedRoleId}
      />
      {selectedRole ? (
        <RolePermissionsEditor
          // Reset lựa chọn khi đổi role hoặc khi server trả về bộ quyền mới.
          key={`${selectedRole.id}:${selectedRole.permissionCodes.join(',')}`}
          role={selectedRole}
          definitions={definitionsQuery.data}
        />
      ) : null}
    </div>
  );
}
