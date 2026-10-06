'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { ErrorAlert } from '@/components/feedback/error-alert';
import { FormField } from '@/components/forms/form-field';
import { Button } from '@/components/ui/button';
import { DEFAULT_AUTHENTICATED_ROUTE, ROUTES } from '@/config/routes';
import { toSafeInternalPath } from '@/utils/safe-redirect';

import { useLogin } from '../hooks/use-login';
import { useSessionBootstrap } from '../hooks/use-session-bootstrap';
import { type LoginFormValues, loginSchema } from '../schemas/login.schema';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetPath = toSafeInternalPath(searchParams.get('next'), DEFAULT_AUTHENTICATED_ROUTE);
  const sessionStatus = useSessionBootstrap();
  const loginMutation = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  // Đã có phiên (vd: mở lại tab) → không cần đăng nhập lại.
  useEffect(() => {
    if (sessionStatus === 'authenticated' && !loginMutation.isPending) {
      router.replace(targetPath);
    }
  }, [sessionStatus, loginMutation.isPending, router, targetPath]);

  const onSubmit = handleSubmit((values) => {
    loginMutation.mutate(values, {
      onSuccess: (session) => {
        router.replace(session.user.mustChangePassword ? ROUTES.changePassword : targetPath);
      },
    });
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      {loginMutation.error ? <ErrorAlert message={loginMutation.error.message} /> : null}
      <FormField
        id="username"
        label="Tên đăng nhập"
        autoComplete="username"
        autoFocus
        error={errors.username}
        {...register('username')}
      />
      <FormField
        id="password"
        label="Mật khẩu"
        type="password"
        autoComplete="current-password"
        error={errors.password}
        {...register('password')}
      />
      <Button type="submit" disabled={loginMutation.isPending} className="w-full">
        {loginMutation.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </Button>
    </form>
  );
}
