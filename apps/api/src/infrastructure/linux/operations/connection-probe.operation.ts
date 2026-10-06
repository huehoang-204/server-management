import { type AllowedOperation, rejectParams } from './allowed-operation.interface';

const PROBE_TOKEN = 'sms-probe-ok';

/** Lệnh rẻ nhất để xác nhận kết nối + quyền chạy lệnh. */
export const connectionProbeOperation: AllowedOperation<void, boolean> = {
  id: 'connection.probe',
  privileged: false,
  timeoutMs: 5_000,
  validateParams: rejectParams,
  buildCommand: () => ['echo', PROBE_TOKEN],
  parseOutput: ({ stdout }) => stdout.trim() === PROBE_TOKEN,
};
