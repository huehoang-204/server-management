import { type ApiErrorDetail, ErrorCode } from '@sms/shared-types';

/** Lỗi đã chuẩn hoá từ API ({ success: false, error }) hoặc lỗi mạng. */
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly status: number,
    readonly details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static network(): ApiError {
    return new ApiError(ErrorCode.SERVICE_UNAVAILABLE, 'Không kết nối được tới máy chủ', 0);
  }
}
