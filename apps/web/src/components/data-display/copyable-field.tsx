'use client';

import { Check, Copy } from 'lucide-react';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';

interface CopyableFieldProps {
  value: string;
  label: string;
  monospace?: boolean;
}

/**
 * Ô chỉ đọc + nút copy. Clipboard API cần HTTPS/localhost → nếu không dùng được thì
 * bôi đen sẵn để người dùng tự copy.
 */
export function CopyableField({ value, label, monospace = false }: CopyableFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      inputRef.current?.select();
    }
  };

  return (
    <div className="flex gap-2">
      <Input
        ref={inputRef}
        readOnly
        value={value}
        aria-label={label}
        className={cn(monospace && 'font-mono text-xs')}
        onFocus={(event) => event.target.select()}
      />
      <Button type="button" variant="outline" onClick={copy} aria-label={`Copy ${label}`}>
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      </Button>
    </div>
  );
}
