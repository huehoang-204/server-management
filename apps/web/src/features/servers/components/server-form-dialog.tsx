'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type CreateServerRequest, type ServerDetail } from '@sms/shared-types';
import { Controller, useForm, useWatch } from 'react-hook-form';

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { type ApiError } from '@/services/api-error';
import { applyApiFieldErrors } from '@/utils/apply-api-field-errors';

import {
  type ServerFormInput,
  serverFormSchema,
  type ServerFormValues,
} from '../schemas/server-form.schema';

const SERVER_FIELDS = [
  'name',
  'hostname',
  'ipAddress',
  'sshPort',
  'sshUsername',
  'hostKeyFingerprint',
  'location',
  'description',
] as const;

interface ServerFormDialogProps {
  /** Không truyền = tạo mới. */
  server?: ServerDetail;
  pending: boolean;
  error: ApiError | null;
  onSubmit: (request: CreateServerRequest, setFieldErrors: (error: ApiError) => void) => void;
  onClose: () => void;
}

function toDefaults(server?: ServerDetail): ServerFormInput {
  return {
    name: server?.name ?? '',
    hostname: server?.hostname ?? '',
    ipAddress: server?.ipAddress ?? '',
    connectionType: server?.connectionType === 'LOCAL' ? 'LOCAL' : 'SSH',
    sshPort: server?.sshPort ?? 22,
    sshUsername: server?.sshUsername ?? 'sms-agent',
    hostKeyFingerprint: server?.hostKeyFingerprint ?? '',
    location: server?.location ?? '',
    description: server?.description ?? '',
  };
}

/** Chuỗi rỗng → undefined để không gửi field trống lên API. */
function toRequest(values: ServerFormValues): CreateServerRequest {
  const optional = (value: string) => (value.length > 0 ? value : undefined);
  const isSsh = values.connectionType === 'SSH';
  return {
    name: values.name,
    hostname: values.hostname,
    ipAddress: optional(values.ipAddress),
    connectionType: values.connectionType,
    sshPort: isSsh ? values.sshPort : undefined,
    sshUsername: isSsh ? optional(values.sshUsername) : undefined,
    hostKeyFingerprint: isSsh ? optional(values.hostKeyFingerprint) : undefined,
    location: optional(values.location),
    description: optional(values.description),
  };
}

export function ServerFormDialog({
  server,
  pending,
  error,
  onSubmit,
  onClose,
}: ServerFormDialogProps) {
  const isEdit = Boolean(server);
  const form = useForm<ServerFormInput, unknown, ServerFormValues>({
    resolver: zodResolver(serverFormSchema),
    defaultValues: toDefaults(server),
  });
  const { errors } = form.formState;
  const isSsh = useWatch({ control: form.control, name: 'connectionType' }) === 'SSH';

  const submit = form.handleSubmit((values) =>
    onSubmit(toRequest(values), (apiError) =>
      applyApiFieldErrors(apiError.details, SERVER_FIELDS, form.setError),
    ),
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Sửa server' : 'Thêm server'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Đổi host, port hoặc user sẽ mở lại kết nối.'
              : 'Sau khi tạo: cấu hình SSH key rồi kiểm tra kết nối.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {error && error.details.length === 0 ? <ErrorAlert message={error.message} /> : null}
          <FormField
            id="server-name"
            label="Tên server"
            placeholder="AIoT-01"
            error={errors.name}
            {...form.register('name')}
          />
          {isEdit ? null : (
            <div className="grid gap-2">
              <Label htmlFor="server-connection-type">Kiểu kết nối</Label>
              <Controller
                control={form.control}
                name="connectionType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="server-connection-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SSH">SSH — server từ xa</SelectItem>
                      <SelectItem value="LOCAL">LOCAL — chính máy chạy backend</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="server-hostname"
              label="Hostname"
              error={errors.hostname}
              {...form.register('hostname')}
            />
            <FormField
              id="server-ip"
              label="IP (tuỳ chọn)"
              error={errors.ipAddress}
              {...form.register('ipAddress')}
            />
          </div>
          {isSsh ? (
            <>
              <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
                <FormField
                  id="server-ssh-user"
                  label="User SSH"
                  error={errors.sshUsername}
                  {...form.register('sshUsername')}
                />
                <FormField
                  id="server-ssh-port"
                  label="Port"
                  type="number"
                  error={errors.sshPort}
                  {...form.register('sshPort')}
                />
              </div>
              <FormField
                id="server-host-key"
                label="Host key fingerprint (tuỳ chọn)"
                placeholder="SHA256:… — bỏ trống để ghi nhận ở lần kết nối đầu"
                error={errors.hostKeyFingerprint}
                {...form.register('hostKeyFingerprint')}
              />
            </>
          ) : null}
          <FormField
            id="server-location"
            label="Vị trí (tuỳ chọn)"
            error={errors.location}
            {...form.register('location')}
          />
          <FormField
            id="server-description"
            label="Mô tả (tuỳ chọn)"
            error={errors.description}
            {...form.register('description')}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Huỷ
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Đang lưu…' : isEdit ? 'Lưu' : 'Tạo server'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
