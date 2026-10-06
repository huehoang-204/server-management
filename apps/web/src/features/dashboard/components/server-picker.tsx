'use client';

import { type ServerSummary } from '@sms/shared-types';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ServerStatusBadge } from '@/features/servers/components/server-status-badge';

interface ServerPickerProps {
  servers: ServerSummary[];
  value: string;
  onChange: (serverId: string) => void;
}

export function ServerPicker({ servers, value, onChange }: ServerPickerProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-60" aria-label="Chọn server">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {servers.map((server) => (
          <SelectItem key={server.id} value={server.id}>
            <span className="flex w-full items-center justify-between gap-3">
              {server.name}
              <ServerStatusBadge status={server.status} className="text-xs font-normal" />
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
