import { LINUX_OPERATIONS } from '../../linux/operations';
import {
  type AllowedOperation,
  rejectParams,
} from '../../linux/operations/allowed-operation.interface';
import { OperationRegistry } from '../../linux/operations/operation.registry';
import { systemInfoOperation } from '../../linux/operations/system-info.operation';
import { type ServerConnectionError } from '../server-connection.error';

import { LocalConnection } from './local.connection';

function operation(
  overrides: Partial<AllowedOperation<void, string>>,
): AllowedOperation<void, string> {
  return {
    id: 'test.op',
    privileged: false,
    validateParams: rejectParams,
    buildCommand: () => ['echo', 'hi'],
    parseOutput: ({ stdout }) => stdout.trim(),
    ...overrides,
  };
}

async function errorKind(promise: Promise<unknown>): Promise<string | null> {
  return promise.then(() => null).catch((error: ServerConnectionError) => error.kind);
}

describe('LocalConnection (chạy thật trên máy test)', () => {
  it('healthCheck + system.info trả dữ liệu thật', async () => {
    const connection = new LocalConnection(new OperationRegistry(LINUX_OPERATIONS), 10_000);
    const health = await connection.healthCheck();
    const info = await connection.executeAllowedOperation(systemInfoOperation, undefined);

    expect(health.latencyMs).toBeGreaterThanOrEqual(0);
    expect(info.cpuCores).toBeGreaterThan(0);
    expect(info.kernelVersion).toBeTruthy();
  });

  it('từ chối operation không có trong registry', async () => {
    const connection = new LocalConnection(new OperationRegistry(LINUX_OPERATIONS), 10_000);
    expect(await errorKind(connection.executeAllowedOperation(operation({}), undefined))).toBe(
      'OPERATION_NOT_ALLOWED',
    );
  });

  it('từ chối operation privileged dù đã đăng ký', async () => {
    const privileged = operation({ id: 'test.privileged', privileged: true });
    const connection = new LocalConnection(new OperationRegistry([privileged]), 10_000);
    expect(await errorKind(connection.executeAllowedOperation(privileged, undefined))).toBe(
      'OPERATION_NOT_ALLOWED',
    );
  });

  it('exit code khác 0 → COMMAND_FAILED', async () => {
    const failing = operation({ id: 'test.fail', buildCommand: () => ['false'] });
    const connection = new LocalConnection(new OperationRegistry([failing]), 10_000);
    expect(await errorKind(connection.executeAllowedOperation(failing, undefined))).toBe(
      'COMMAND_FAILED',
    );
  });

  it('quá timeout → TIMEOUT', async () => {
    const slow = operation({ id: 'test.slow', timeoutMs: 200, buildCommand: () => ['sleep', '5'] });
    const connection = new LocalConnection(new OperationRegistry([slow]), 10_000);
    expect(await errorKind(connection.executeAllowedOperation(slow, undefined))).toBe('TIMEOUT');
  });

  it('không chạy qua shell: ký tự đặc biệt chỉ là dữ liệu', async () => {
    const echo = operation({ id: 'test.echo', buildCommand: () => ['echo', '$(id); `whoami`'] });
    const connection = new LocalConnection(new OperationRegistry([echo]), 10_000);
    expect(await connection.executeAllowedOperation(echo, undefined)).toBe('$(id); `whoami`');
  });
});
