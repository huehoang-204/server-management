'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type UserSummary } from '@sms/shared-types';
import { useForm } from 'react-hook-form';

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
import { applyApiFieldErrors } from '@/utils/apply-api-field-errors';

import { useUpdateUser } from '../hooks/use-user-mutations';
import { type EditUserFormValues, editUserSchema } from '../schemas/user-form.schema';

const FORM_FIELDS = ['fullName', 'email'] as const;

interface EditUserDialogProps {
  user: UserSummary;
  onClose: () => void;
}

/** Mount lại theo user (key) nên defaultValues luôn đúng user đang sửa. */
export function EditUserDialog({ user, onClose }: EditUserDialogProps) {
  const mutation = useUpdateUser();
  const form = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: { fullName: user.fullName, email: user.email },
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    mutation.mutate(
      { userId: user.id, request: values },
      {
        onSuccess: onClose,
        onError: (error) => applyApiFieldErrors(error.details, FORM_FIELDS, form.setError),
      },
    ),
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sửa thông tin</DialogTitle>
          <DialogDescription>Tên đăng nhập {user.username} không đổi được.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          {mutation.error && mutation.error.details.length === 0 ? (
            <ErrorAlert message={mutation.error.message} />
          ) : null}
          <FormField
            id="edit-fullName"
            label="Họ tên"
            error={errors.fullName}
            {...form.register('fullName')}
          />
          <FormField
            id="edit-email"
            label="Email"
            type="email"
            error={errors.email}
            {...form.register('email')}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Huỷ
            </Button>
            <Button type="submit" disabled={!isDirty || mutation.isPending}>
              {mutation.isPending ? 'Đang lưu…' : 'Lưu'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
