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
  [ErrorCode.TOKEN_EXPIRED]: {
    status: HttpStatus.UNAUTHORIZED,
    defaultMessage: 'Phiên đăng nhập đã hết hạn',
  },
  [ErrorCode.INVALID_CREDENTIALS]: {
    status: HttpStatus.UNAUTHORIZED,
    defaultMessage: 'Tên đăng nhập hoặc mật khẩu không đúng',
  },
  [ErrorCode.INVALID_CURRENT_PASSWORD]: {
    status: HttpStatus.BAD_REQUEST,
    defaultMessage: 'Mật khẩu hiện tại không đúng',
  },
  [ErrorCode.ACCOUNT_DISABLED]: {
    status: HttpStatus.FORBIDDEN,
    defaultMessage: 'Tài khoản đã bị vô hiệu hoá',
  },
  [ErrorCode.PASSWORD_CHANGE_REQUIRED]: {
    status: HttpStatus.FORBIDDEN,
    defaultMessage: 'Cần đổi mật khẩu trước khi tiếp tục',
  },
  [ErrorCode.FORBIDDEN]: {
    status: HttpStatus.FORBIDDEN,
    defaultMessage: 'Không có quyền thực hiện thao tác này',
  },
  [ErrorCode.NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    defaultMessage: 'Không tìm thấy tài nguyên',
  },
  [ErrorCode.USER_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    defaultMessage: 'User không tồn tại',
  },
  [ErrorCode.ROLE_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    defaultMessage: 'Role không tồn tại',
  },
  [ErrorCode.USERNAME_TAKEN]: {
    status: HttpStatus.CONFLICT,
    defaultMessage: 'Tên đăng nhập đã được sử dụng',
  },
  [ErrorCode.EMAIL_TAKEN]: {
    status: HttpStatus.CONFLICT,
    defaultMessage: 'Email đã được sử dụng',
  },
  [ErrorCode.INVALID_STATE_TRANSITION]: {
    status: HttpStatus.CONFLICT,
    defaultMessage: 'Không thể thực hiện thao tác ở trạng thái hiện tại',
  },
  [ErrorCode.PASSWORD_RESET_TOKEN_INVALID]: {
    status: HttpStatus.BAD_REQUEST,
    defaultMessage: 'Link đặt mật khẩu không hợp lệ hoặc đã hết hạn',
  },
  [ErrorCode.SERVER_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    defaultMessage: 'Server không tồn tại',
  },
  [ErrorCode.SERVER_NAME_TAKEN]: {
    status: HttpStatus.CONFLICT,
    defaultMessage: 'Tên server đã được sử dụng',
  },
  [ErrorCode.SERVER_DECOMMISSIONED]: {
    status: HttpStatus.CONFLICT,
    defaultMessage: 'Server đã ngừng sử dụng',
  },
  [ErrorCode.INVALID_SSH_KEY]: {
    status: HttpStatus.BAD_REQUEST,
    defaultMessage: 'SSH private key không hợp lệ hoặc sai passphrase',
  },
  [ErrorCode.SERVER_CREDENTIAL_MISSING]: {
    status: HttpStatus.CONFLICT,
    defaultMessage: 'Server chưa được cấu hình SSH key',
  },
  [ErrorCode.SERVER_UNREACHABLE]: {
    status: HttpStatus.BAD_GATEWAY,
    defaultMessage: 'Không kết nối được tới server',
  },
  [ErrorCode.SERVER_AUTH_FAILED]: {
    status: HttpStatus.BAD_GATEWAY,
    defaultMessage: 'Server từ chối xác thực SSH key',
  },
  [ErrorCode.HOST_KEY_MISMATCH]: {
    status: HttpStatus.BAD_GATEWAY,
    defaultMessage: 'Host key của server không khớp với giá trị đã lưu',
  },
  [ErrorCode.SERVER_OPERATION_FAILED]: {
    status: HttpStatus.BAD_GATEWAY,
    defaultMessage: 'Thao tác trên server thất bại',
  },
  [ErrorCode.CONNECTION_TYPE_UNSUPPORTED]: {
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    defaultMessage: 'Kiểu kết nối này chưa được hỗ trợ',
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
  [HttpStatus.UNPROCESSABLE_ENTITY]: ErrorCode.VALIDATION_FAILED,
};
