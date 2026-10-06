import { ErrorCode, ServerConnectionType, ServerStatus } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';

export interface ServerConnectionSettings {
  connectionType: ServerConnectionType;
  sshUsername: string | null;
}

/** Server đã ngừng sử dụng chỉ còn để xem lịch sử — không sửa, không kết nối. */
export function assertServerActive(server: { status: ServerStatus }): void {
  if (server.status === ServerStatus.DECOMMISSIONED) {
    throw new DomainException(ErrorCode.SERVER_DECOMMISSIONED);
  }
}

export function assertSupportedConnection(settings: ServerConnectionSettings): void {
  if (settings.connectionType === ServerConnectionType.AGENT) {
    throw new DomainException(
      ErrorCode.CONNECTION_TYPE_UNSUPPORTED,
      'Kết nối qua agent chưa được hỗ trợ',
    );
  }
  if (settings.connectionType === ServerConnectionType.SSH && !settings.sshUsername) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Server SSH cần sshUsername', [
      { field: 'sshUsername', message: 'Bắt buộc với kết nối SSH' },
    ]);
  }
}

/** Chỉ server SSH dùng SSH key; LOCAL chạy lệnh bằng quyền của tiến trình API. */
export function assertUsesSshCredential(server: { connectionType: ServerConnectionType }): void {
  if (server.connectionType !== ServerConnectionType.SSH) {
    throw new DomainException(ErrorCode.CONFLICT, 'Chỉ server kết nối SSH mới cần SSH key');
  }
}
