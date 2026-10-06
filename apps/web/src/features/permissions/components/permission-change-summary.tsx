import { type PermissionCode } from '@sms/shared-types';

interface PermissionChangeSummaryProps {
  added: PermissionCode[];
  removed: PermissionCode[];
  userCount: number;
}

export function PermissionChangeSummary({
  added,
  removed,
  userCount,
}: PermissionChangeSummaryProps) {
  return (
    <span className="grid gap-2">
      <span>Thay đổi có hiệu lực ngay với {userCount} user đang dùng role này.</span>
      {added.length > 0 ? (
        <span>
          <strong>Thêm:</strong> <span className="font-mono text-xs">{added.join(', ')}</span>
        </span>
      ) : null}
      {removed.length > 0 ? (
        <span>
          <strong>Gỡ:</strong> <span className="font-mono text-xs">{removed.join(', ')}</span>
        </span>
      ) : null}
    </span>
  );
}
