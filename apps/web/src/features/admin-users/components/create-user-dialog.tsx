'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type CreateUserResult, type RoleSummary } from '@sms/shared-types';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { ErrorAlert } from '@/components/feedback/error-alert';
import { FormField } from '@/components/forms/form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { applyApiFieldErrors } from '@/utils/apply-api-field-errors';

import { useCreateUser } from '../hooks/use-user-mutations';
import { type CreateUserFormValues, createUserSchema } from '../schemas/user-form.schema';

import { PasswordLinkPanel } from './password-link-panel';
import { RoleSelect } from './role-select';

const FORM_FIELDS = ['username', 'fullName', 'email', 'roleId'] as const;

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: RoleSummary[];
}

export function CreateUserDialog({ open, onOpenChange, roles }: CreateUserDialogProps) {
  const [result, setResult] = useState<CreateUserResult | null>(null);
  const mutation = useCreateUser();
  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { username: '', fullName: '', email: '', roleId: '' },
  });
  const { errors } = form.formState;

  const handleOpenChange = (nextOpen: boolean) => {
    if (mutation.isPending) return;
    if (!nextOpen) {
      form.reset();
      mutation.reset();
      setResult(null);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = form.handleSubmit((values) =>
    mutation.mutate(values, {
      onSuccess: setResult,
      onError: (error) => applyApiFieldErrors(error.details, FORM_FIELDS, form.setError),
    }),
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{result ? 'Đã tạo user' : 'Thêm user'}</DialogTitle>
          <DialogDescription>
            {result
              ? `Tài khoản ${result.user.username} đã được tạo.`
              : 'Người dùng tự đặt mật khẩu qua link được tạo sau bước này.'}
          </DialogDescription>
        </DialogHeader>
        {result ? (
          <>
            <PasswordLinkPanel link={result.passwordSetup} />
            <DialogFooter>
              <Button onClick={() => handleOpenChange(false)}>Xong</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-4" noValidate>
            {mutation.error && mutation.error.details.length === 0 ? (
              <ErrorAlert message={mutation.error.message} />
            ) : null}
            <FormField
              id="create-username"
              label="Tên đăng nhập"
              autoComplete="off"
              error={errors.username}
              {...form.register('username')}
            />
            <FormField
              id="create-fullName"
              label="Họ tên"
              error={errors.fullName}
              {...form.register('fullName')}
            />
            <FormField
              id="create-email"
              label="Email"
              type="email"
              error={errors.email}
              {...form.register('email')}
            />
            <div className="grid gap-2">
              <Label htmlFor="create-role">Role</Label>
              <Controller
                control={form.control}
                name="roleId"
                render={({ field }) => (
                  <RoleSelect
                    id="create-role"
                    roles={roles}
                    value={field.value}
                    onValueChange={field.onChange}
                    invalid={Boolean(errors.roleId)}
                  />
                )}
              />
              {errors.roleId ? (
                <p className="text-sm text-destructive">{errors.roleId.message}</p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Đang tạo…' : 'Tạo user'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
