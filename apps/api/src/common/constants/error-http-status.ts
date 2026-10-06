import { HttpStatus } from '@nestjs/common';
import { ErrorCode } from '@sms/shared-types';

interface ErrorDefinition {
  status: HttpStatus;
  defaultMessage: string;
}

/** Nơi duy nhất ánh xạ ErrorCode → HTTP status + message mặc định. */
export const ERROR_DEFINITIONS: Record<ErrorCode, ErrorDefinition> = {
  [ErrorCode.VALIDATION_FAILED]: {
    status: HttpStatus.BAD_REQUEST,
    defaultMessage: 'Dữ liệu không hợp lệ',
  },
  [ErrorCode.UNAUTHORIZED]: {
    status: HttpStatus.UNAUTHORIZED,
    defaultMessage: 'Chưa đăng nhập hoặc phiên đã hết hạn',
  },
  [ErrorCode.FORBIDDEN]: {
    status: HttpStatus.FORBIDDEN,
    defaultMessage: 'Không có quyền thực hiện thao tác này',
  },
  [ErrorCode.NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    defaultMessage: 'Không tìm thấy tài nguyên',
  },
  [ErrorCode.CONFLICT]: {
    status: HttpStatus.CONFLICT,
    defaultMessage: 'Dữ liệu bị xung đột',
  },
  [ErrorCode.RATE_LIMITED]: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    defaultMessage: 'Quá nhiều yêu cầu, vui lòng thử lại sau',
  },
  [ErrorCode.SERVICE_UNAVAILABLE]: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    defaultMessage: 'Dịch vụ tạm thời không khả dụng',
  },
  [ErrorCode.INTERNAL_ERROR]: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    defaultMessage: 'Lỗi hệ thống',
  },
};

/** Dùng khi framework ném HttpException thuần (không phải DomainException). */
export const HTTP_STATUS_TO_ERROR_CODE: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.VALIDATION_FAILED,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.RATE_LIMITED,
  [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
};
