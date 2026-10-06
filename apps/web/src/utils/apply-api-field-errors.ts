import { type ApiErrorDetail } from '@sms/shared-types';
import { type FieldValues, type Path, type UseFormSetError } from 'react-hook-form';

/**
 * Gắn lỗi validate theo field từ API (error.details) vào form.
 * Trả về true nếu có ít nhất một field được gắn lỗi.
 */
export function applyApiFieldErrors<TValues extends FieldValues>(
  details: ApiErrorDetail[],
  knownFields: ReadonlyArray<Path<TValues>>,
  setError: UseFormSetError<TValues>,
): boolean {
  let applied = false;
  for (const detail of details) {
    const field = knownFields.find((name) => name === detail.field);
    if (field) {
      setError(field, { type: 'server', message: detail.message });
      applied = true;
    }
  }
  return applied;
}
