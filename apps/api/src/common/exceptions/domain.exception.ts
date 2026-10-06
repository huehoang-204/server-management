import { HttpException } from '@nestjs/common';
import { type ApiErrorDetail, type ErrorCode } from '@sms/shared-types';

import { ERROR_DEFINITIONS } from '../constants/error-http-status';

/**
 * Lỗi nghiệp vụ có mã. Service ném exception này; AllExceptionsFilter chuyển thành
 * { success: false, error: { code, message, details } }.
 */
export class DomainException extends HttpException {
  readonly code: ErrorCode;
  readonly details?: ApiErrorDetail[];

  constructor(code: ErrorCode, message?: string, details?: ApiErrorDetail[]) {
    const definition = ERROR_DEFINITIONS[code];
    super(message ?? definition.defaultMessage, definition.status);
    this.code = code;
    this.details = details;
  }
}
