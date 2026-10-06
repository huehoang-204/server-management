import { type PermissionCode, type PermissionDefinition } from '@sms/shared-types';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface PermissionGroupFieldsetProps {
  legend: string;
  definitions: PermissionDefinition[];
  selected: ReadonlySet<PermissionCode>;
  isLocked: (code: PermissionCode) => boolean;
  onToggle: (code: PermissionCode, checked: boolean) => void;
}

export function PermissionGroupFieldset({
  legend,
  definitions,
  selected,
  isLocked,
  onToggle,
}: PermissionGroupFieldsetProps) {
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1 text-sm font-semibold">{legend}</legend>
      {definitions.map((definition) => {
        const id = `permission-${definition.code}`;
        return (
          <div key={definition.code} className="flex items-start gap-3">
            <Checkbox
              id={id}
              checked={selected.has(definition.code)}
              disabled={isLocked(definition.code)}
              onCheckedChange={(checked) => onToggle(definition.code, checked === true)}
            />
            <Label htmlFor={id} className="grid gap-0.5 font-normal leading-snug">
              <span className="font-mono text-xs">{definition.code}</span>
              <span className="text-sm text-muted-foreground">{definition.description}</span>
            </Label>
          </div>
        );
      })}
    </fieldset>
  );
}
