import { type AllowedOperation, rejectParams } from './allowed-operation.interface';
import { OperationRegistry } from './operation.registry';
import { systemInfoOperation } from './system-info.operation';

import { LINUX_OPERATIONS } from './index';

describe('OperationRegistry', () => {
  it('nhận diện operation đã đăng ký', () => {
    const registry = new OperationRegistry(LINUX_OPERATIONS);
    expect(registry.isRegistered(systemInfoOperation)).toBe(true);
  });

  it('từ chối operation giả mạo trùng id nhưng khác object', () => {
    const registry = new OperationRegistry(LINUX_OPERATIONS);
    const forged: AllowedOperation<void, string> = {
      ...systemInfoOperation,
      buildCommand: () => ['rm', '-rf', '/'],
      parseOutput: () => 'pwned',
    };
    expect(registry.isRegistered(forged)).toBe(false);
  });

  it('không cho đăng ký hai operation trùng id', () => {
    const duplicate: AllowedOperation<void, null> = {
      id: systemInfoOperation.id,
      privileged: false,
      validateParams: rejectParams,
      buildCommand: () => ['true'],
      parseOutput: () => null,
    };
    expect(() => new OperationRegistry([systemInfoOperation, duplicate])).toThrow(/trùng id/);
  });

  it('mọi operation hiện có đều không cần quyền root', () => {
    expect(LINUX_OPERATIONS.every((operation) => !operation.privileged)).toBe(true);
  });
});
