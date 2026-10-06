export interface CommandOutput {
  stdout: string;
  stderr: string;
  exitCode: number;
}

/**
 * Thao tác được phép chạy trên server. Chỉ object đã đăng ký trong OperationRegistry mới
 * thực thi được — không tồn tại API nhận chuỗi lệnh tự do.
 */
export interface AllowedOperation<TParams, TResult> {
  readonly id: string;
  /** true → chạy qua wrapper sudo cố định (Phase 8/9). */
  readonly privileged: boolean;
  /** Ghi đè timeout mặc định (SSH_COMMAND_TIMEOUT). */
  readonly timeoutMs?: number;
  /** Validate + chuẩn hoá tham số; ném lỗi nếu không hợp lệ. */
  validateParams(params: unknown): TParams;
  /** argv — mỗi phần tử là một đối số, không phải chuỗi shell ghép từ input. */
  buildCommand(params: TParams): readonly string[];
  parseOutput(output: CommandOutput): TResult;
}

/** Tiện ích cho operation không nhận tham số. */
export function rejectParams(params: unknown): void {
  if (params !== undefined) throw new Error('Operation này không nhận tham số');
}
