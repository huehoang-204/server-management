import { performance } from 'node:perf_hooks';

import {
  type AllowedOperation,
  type CommandOutput,
} from '../linux/operations/allowed-operation.interface';
import { connectionProbeOperation } from '../linux/operations/connection-probe.operation';
import { type OperationRegistry } from '../linux/operations/operation.registry';

import { ServerConnectionError } from './server-connection.error';
import { type ServerConnection } from './server-connection.interface';
import { type ConnectionHealth } from './types/connection-target.type';

/** Giới hạn stdout+stderr mỗi lệnh để một lệnh lỗi không làm tràn bộ nhớ API. */
export const MAX_COMMAND_OUTPUT_BYTES = 8 * 1024 * 1024;
const STDERR_DETAIL_LIMIT = 500;

/** Logic dùng chung cho mọi kiểu kết nối: allowlist, validate, timeout, exit code. */
export abstract class BaseServerConnection implements ServerConnection {
  constructor(
    private readonly registry: OperationRegistry,
    private readonly defaultTimeoutMs: number,
  ) {}

  abstract connect(): Promise<void>;
  abstract disconnect(): Promise<void>;
  protected abstract runCommand(argv: readonly string[], timeoutMs: number): Promise<CommandOutput>;
  protected abstract observedHostKeyFingerprint(): string | null;

  async healthCheck(): Promise<ConnectionHealth> {
    const startedAt = performance.now();
    await this.connect();
    const probeSucceeded = await this.executeAllowedOperation(connectionProbeOperation, undefined);
    if (!probeSucceeded) {
      throw new ServerConnectionError('COMMAND_FAILED', 'Lệnh kiểm tra kết nối trả kết quả lạ');
    }
    return {
      latencyMs: Math.round(performance.now() - startedAt),
      observedHostKeyFingerprint: this.observedHostKeyFingerprint(),
    };
  }

  async executeAllowedOperation<TParams, TResult>(
    operation: AllowedOperation<TParams, TResult>,
    params: TParams,
  ): Promise<TResult> {
    if (!this.registry.isRegistered(operation)) {
      throw new ServerConnectionError(
        'OPERATION_NOT_ALLOWED',
        `Operation chưa đăng ký: ${operation.id}`,
      );
    }
    if (operation.privileged) {
      // Chạy qua wrapper sudo cố định sẽ được bổ sung cùng scripts/server-agent (Phase 8/9).
      throw new ServerConnectionError(
        'OPERATION_NOT_ALLOWED',
        `Chưa hỗ trợ operation đặc quyền: ${operation.id}`,
      );
    }

    const argv = operation.buildCommand(operation.validateParams(params));
    const output = await this.runCommand(argv, operation.timeoutMs ?? this.defaultTimeoutMs);
    if (output.exitCode !== 0) {
      throw new ServerConnectionError(
        'COMMAND_FAILED',
        `Operation ${operation.id} thoát với mã ${output.exitCode}`,
        output.stderr.slice(0, STDERR_DETAIL_LIMIT),
      );
    }
    return operation.parseOutput(output);
  }
}
