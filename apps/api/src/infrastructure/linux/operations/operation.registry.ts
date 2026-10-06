/** Định danh tối thiểu để registry nhận diện một operation (so khớp theo object). */
export interface RegisteredOperation {
  readonly id: string;
  readonly privileged: boolean;
}

/** Allowlist các operation. Connection từ chối mọi operation không có trong đây. */
export class OperationRegistry {
  private readonly operations = new Map<string, RegisteredOperation>();

  constructor(operations: readonly RegisteredOperation[]) {
    for (const operation of operations) {
      if (this.operations.has(operation.id)) {
        throw new Error(`Operation trùng id: ${operation.id}`);
      }
      this.operations.set(operation.id, operation);
    }
  }

  /** So sánh cả id lẫn object để không thể "giả" một operation cùng id. */
  isRegistered(operation: RegisteredOperation): boolean {
    return this.operations.get(operation.id) === operation;
  }
}
