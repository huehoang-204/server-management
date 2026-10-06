export type ServerConnectionErrorKind =
  | 'UNREACHABLE'
  | 'TIMEOUT'
  | 'AUTH_FAILED'
  | 'HOST_KEY_MISMATCH'
  | 'OPERATION_NOT_ALLOWED'
  | 'COMMAND_FAILED'
  | 'OUTPUT_TOO_LARGE';

/**
 * Lỗi tầng hạ tầng (không phải DomainException). Module nghiệp vụ quyết định ánh xạ
 * sang mã lỗi API. `detail` có thể chứa stderr — chỉ log nội bộ, không trả về client.
 */
export class ServerConnectionError extends Error {
  constructor(
    readonly kind: ServerConnectionErrorKind,
    message: string,
    readonly detail?: string,
  ) {
    super(message);
    this.name = 'ServerConnectionError';
  }
}
