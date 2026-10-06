'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NAVIGATION_ITEMS } from '@/config/navigation';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/utils/cn';
import { hasAllPermissions } from '@/utils/permissions';

/** Điều hướng chính (tạm đặt ngang dưới header; Phase 7 chuyển thành sidebar). */
export function AppNav() {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const visibleItems = NAVIGATION_ITEMS.filter((item) =>
    hasAllPermissions(user, item.requiredPermissions ?? []),
  );

  return (
    <nav aria-label="Điều hướng chính" className="border-b bg-card">
      <ul className="mx-auto flex w-full max-w-7xl gap-1 overflow-x-auto px-4 md:px-6">
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors',
                  active
                    ? 'border-primary font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
