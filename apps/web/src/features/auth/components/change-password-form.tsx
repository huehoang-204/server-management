'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { PASSWORD_POLICY } from '@sms/shared-types';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { ErrorAlert } from '@/components/feedback/error-alert';
import { FormField } from '@/components/forms/form-field';
import { Button } from '@/components/ui/button';
import { DEFAULT_AUTHENTICATED_ROUTE } from '@/config/routes';
import { applyApiFieldErrors } from '@/utils/apply-api-field-errors';

import { useChangePassword } from '../hooks/use-change-password';
import {
  type ChangePasswordFormValues,
  changePasswordSchema,
} from '../schemas/change-password.schema';

const SERVER_VALIDATED_FIELDS = ['currentPassword', 'newPassword'] as const;

export function ChangePasswordForm() {
  const router = useRouter();
  const changePasswordMutation = useChangePassword();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(({ currentPassword, newPassword }) => {
    changePasswordMutation.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => router.replace(DEFAULT_AUTHENTICATED_ROUTE),
        onError: (error) => applyApiFieldErrors(error.details, SERVER_VALIDATED_FIELDS, setError),
      },
    );
  });

  const generalError =
    changePasswordMutation.error && changePasswordMutation.error.details.length === 0
      ? changePasswordMutation.error.message
      : null;

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      {generalError ? <ErrorAlert message={generalError} /> : null}
      <FormField
        id="currentPassword"
        label="Mật khẩu hiện tại"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword}
        {...register('currentPassword')}
      />
      <FormField
        id="newPassword"
        label={`Mật khẩu mới (tối thiểu ${PASSWORD_POLICY.minLength} ký tự)`}
        type="password"
        autoComplete="new-password"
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
      <Button type="submit" disabled={changePasswordMutation.isPending}>
        {changePasswordMutation.isPending ? 'Đang lưu…' : 'Đổi mật khẩu'}
      </Button>
    </form>
  );
}
