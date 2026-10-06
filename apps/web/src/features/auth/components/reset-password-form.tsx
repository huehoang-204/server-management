'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ErrorCode } from '@sms/shared-types';
import Link from 'next/link';
import { useForm } from 'react-hook-form';

import { ErrorAlert } from '@/components/feedback/error-alert';
import { FullPageLoader } from '@/components/feedback/full-page-loader';
import { FormField } from '@/components/forms/form-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';

import { useConfirmPasswordReset } from '../hooks/use-confirm-password-reset';
import { useTokenFromFragment } from '../hooks/use-token-from-fragment';
import { type NewPasswordFormValues, newPasswordSchema } from '../schemas/new-password.schema';

const INVALID_LINK_MESSAGE =
  'Link không hợp lệ hoặc đã hết hạn. Liên hệ quản trị viên để nhận link mới.';

export function ResetPasswordForm() {
  const token = useTokenFromFragment();
  const mutation = useConfirmPasswordReset();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  if (token === undefined) return <FullPageLoader />;
  if (token === null || mutation.error?.code === ErrorCode.PASSWORD_RESET_TOKEN_INVALID) {
    return <ErrorAlert message={INVALID_LINK_MESSAGE} />;
  }
  if (mutation.isSuccess) {
    return (
      <div className="grid gap-4">
        <Alert>
          <AlertDescription>Đã đặt mật khẩu. Bạn có thể đăng nhập ngay.</AlertDescription>
        </Alert>
        <Button asChild>
          <Link href={ROUTES.login}>Đăng nhập</Link>
        </Button>
      </div>
    );
  }

  const onSubmit = handleSubmit(({ newPassword }) => mutation.mutate({ token, newPassword }));

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      {mutation.error ? <ErrorAlert message={mutation.error.message} /> : null}
      <FormField
        id="newPassword"
        label="Mật khẩu mới"
        type="password"
        autoComplete="new-password"
        autoFocus
        error={errors.newPassword}
        {...register('newPassword')}
      />
      <FormField
        id="confirmPassword"
        label="Nhập lại mật khẩu mới"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword}
        {...register('confirmPassword')}
      />
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'Đang lưu…' : 'Đặt mật khẩu'}
      </Button>
    </form>
  );
}
