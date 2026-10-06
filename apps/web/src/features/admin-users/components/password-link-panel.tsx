'use client';

import { type PasswordSetupLink } from '@sms/shared-types';
import { Check, Copy } from 'lucide-react';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDateTime } from '@/utils/format-date-time';

/**
 * Link đặt mật khẩu chỉ hiển thị MỘT lần. Clipboard API cần HTTPS/localhost → nếu không
 * dùng được thì bôi đen sẵn để người dùng tự copy.
 */
export function PasswordLinkPanel({ link }: { link: PasswordSetupLink }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      inputRef.current?.select();
    }
  };

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        Gửi link này cho người dùng để họ tự đặt mật khẩu. Link dùng được một lần, hết hạn lúc{' '}
        <strong>{formatDateTime(link.expiresAt)}</strong> và sẽ không hiển thị lại.
      </p>
      <div className="flex gap-2">
        <Input
          ref={inputRef}
          readOnly
          value={link.url}
          aria-label="Link đặt mật khẩu"
          onFocus={(event) => event.target.select()}
        />
        <Button type="button" variant="outline" onClick={copy} aria-label="Copy link">
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        </Button>
      </div>
    </div>
  );
}
