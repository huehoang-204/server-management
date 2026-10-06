import { type PasswordSetupLink } from '@sms/shared-types';

import { CopyableField } from '@/components/data-display/copyable-field';
import { formatDateTime } from '@/utils/format-date-time';

/** Link đặt mật khẩu chỉ hiển thị MỘT lần. */
export function PasswordLinkPanel({ link }: { link: PasswordSetupLink }) {
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        Gửi link này cho người dùng để họ tự đặt mật khẩu. Link dùng được một lần, hết hạn lúc{' '}
        <strong>{formatDateTime(link.expiresAt)}</strong> và sẽ không hiển thị lại.
      </p>
      <CopyableField value={link.url} label="Link đặt mật khẩu" />
    </div>
  );
}
