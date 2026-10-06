import { type RoleSummary } from '@sms/shared-types';
import { Lock } from 'lucide-react';

import { cn } from '@/utils/cn';

interface RoleListProps {
  roles: RoleSummary[];
  selectedRoleId: string | null;
  onSelect: (roleId: string) => void;
}

export function RoleList({ roles, selectedRoleId, onSelect }: RoleListProps) {
  return (
    <ul className="grid content-start gap-2" aria-label="Danh sách role">
      {roles.map((role) => (
        <li key={role.id}>
          <button
            type="button"
            onClick={() => onSelect(role.id)}
            aria-pressed={role.id === selectedRoleId}
            className={cn(
              'w-full rounded-lg border bg-card p-3 text-left transition-colors hover:bg-accent',
              role.id === selectedRoleId && 'border-primary ring-1 ring-primary',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{role.name}</span>
              {role.isEditable ? null : (
                <Lock className="size-3.5 text-muted-foreground" aria-label="Không chỉnh được" />
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {role.code} · {role.permissionCodes.length} quyền · {role.userCount} user
            </p>
          </button>
        </li>
      ))}
    </ul>
  );
}
