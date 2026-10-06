'use client';

import { LogOut } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth.store';

import { useLogout } from '../hooks/use-logout';

export function UserMenu() {
  const user = useAuthStore((state) => state.user);
  const logoutMutation = useLogout();
  if (!user) return null;

  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right leading-tight sm:block">
        <p className="text-sm font-medium">{user.fullName}</p>
        <p className="text-xs text-muted-foreground">{user.role.name}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => logoutMutation.mutate()}
        disabled={logoutMutation.isPending}
      >
        <LogOut aria-hidden />
        <span>Đăng xuất</span>
      </Button>
    </div>
  );
}
