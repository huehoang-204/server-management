import { type RoleSummary } from '@sms/shared-types';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

/** Radix Select không cho value rỗng → dùng giá trị đặc biệt cho "tất cả". */
export const ALL_ROLES_VALUE = '__all__';

interface RoleSelectProps {
  id?: string;
  roles: RoleSummary[];
  value: string;
  onValueChange: (roleId: string) => void;
  placeholder?: string;
  includeAllOption?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}

export function RoleSelect({
  id,
  roles,
  value,
  onValueChange,
  placeholder = 'Chọn role',
  includeAllOption = false,
  disabled,
  invalid,
}: RoleSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid || undefined}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {includeAllOption ? <SelectItem value={ALL_ROLES_VALUE}>Tất cả role</SelectItem> : null}
        {roles.map((role) => (
          <SelectItem key={role.id} value={role.id}>
            {role.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
