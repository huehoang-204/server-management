import { type ReactNode } from 'react';

export interface InfoItem {
  label: string;
  value: ReactNode;
}

/** Danh sách nhãn/giá trị hai cột dùng trong các card chi tiết server. */
export function InfoList({ items }: { items: InfoItem[] }) {
  return (
    <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-2 text-sm">
      {items.map((item) => (
        <div key={item.label} className="contents">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="min-w-0 break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
