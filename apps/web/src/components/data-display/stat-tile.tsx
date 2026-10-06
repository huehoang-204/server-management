import { type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

import { Card, CardContent } from '@/components/ui/card';

interface StatTileProps {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  unit?: string;
  /** Góc phải dòng tiêu đề — vd: LevelIndicator. */
  badge?: ReactNode;
  /** Meter / sparkline. */
  visual?: ReactNode;
  footer?: ReactNode;
}

/** Ô KPI: nhãn · giá trị lớn · trực quan · chi tiết phụ. */
export function StatTile({ label, icon: Icon, value, unit, badge, visual, footer }: StatTileProps) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex h-full flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Icon className="size-4" aria-hidden />
            {label}
          </span>
          {badge}
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-semibold tracking-tight">{value}</span>
          {unit ? <span className="text-sm text-muted-foreground">{unit}</span> : null}
        </div>
        {visual}
        {footer ? <div className="mt-auto text-xs text-muted-foreground">{footer}</div> : null}
      </CardContent>
    </Card>
  );
}
