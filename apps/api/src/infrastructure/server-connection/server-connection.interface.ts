import { type AllowedOperation } from '../linux/operations/allowed-operation.interface';

import { type ConnectionHealth } from './types/connection-target.type';

/**
 * Kết nối tới một server. Không có phương thức chạy chuỗi lệnh tuỳ ý — chỉ operation
 * đã đăng ký. Implementation: LocalConnection, SshConnection (sau này: AgentConnection).
 */
export interface ServerConnection {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  healthCheck(): Promise<ConnectionHealth>;
  executeAllowedOperation<TParams, TResult>(
    operation: AllowedOperation<TParams, TResult>,
    params: TParams,
  ): Promise<TResult>;
}
