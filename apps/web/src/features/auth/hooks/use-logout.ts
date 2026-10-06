import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { ROUTES } from '@/config/routes';
import { useAuthStore } from '@/stores/auth.store';

import { logout } from '../services/auth.api';

/** Luôn xoá phiên phía client kể cả khi gọi API thất bại (mạng lỗi). */
export function useLogout() {
  const clearSession = useAuthStore((state) => state.clearSession);
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearSession();
      queryClient.clear();
      router.replace(ROUTES.login);
    },
  });
}
