import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { type ApiErrorBody, type ApiErrorResponse, ErrorCode } from '@sms/shared-types';
import { type Response } from 'express';

import { ERROR_DEFINITIONS, HTTP_STATUS_TO_ERROR_CODE } from '../constants/error-http-status';
import { DomainException } from '../exceptions/domain.exception';

interface NormalizedError {
  status: number;
  body: ApiErrorBody;
}

/** Chuẩn hoá mọi lỗi thành ApiErrorResponse. Không bao giờ trả stack trace cho client. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.normalize(exception);

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    const payload: ApiErrorResponse = { success: false, error: body };
    response.status(status).json(payload);
  }

  private normalize(exception: unknown): NormalizedError {
    if (exception instanceof DomainException) {
      return {
        status: exception.getStatus(),
        body: { code: exception.code, message: exception.message, details: exception.details },
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code = HTTP_STATUS_TO_ERROR_CODE[status] ?? ErrorCode.INTERNAL_ERROR;
      const useDefaultMessage =
        status >= HttpStatus.INTERNAL_SERVER_ERROR || status === HttpStatus.TOO_MANY_REQUESTS;
      const message = useDefaultMessage
        ? ERROR_DEFINITIONS[code].defaultMessage
        : exception.message;
      return { status, body: { code, message } };
    }

    const internal = ERROR_DEFINITIONS[ErrorCode.INTERNAL_ERROR];
    return {
      status: internal.status,
      body: { code: ErrorCode.INTERNAL_ERROR, message: internal.defaultMessage },
    };
  }
}
