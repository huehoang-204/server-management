import { type ServerHealthResult } from '@sms/shared-types';
import { CircleCheck, CircleX } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

/** Gợi ý khắc phục theo mã lỗi — admin biết phải làm gì tiếp. */
const REMEDIATION: Record<NonNullable<ServerHealthResult['error']>['code'], string> = {
  SERVER_UNREACHABLE: 'Kiểm tra hostname/IP, port, firewall và sshd trên server.',
  SERVER_AUTH_FAILED: 'Kiểm tra public key đã được thêm vào authorized_keys của user SSH chưa.',
  HOST_KEY_MISMATCH:
    'Host key thay đổi: nếu server vừa cài lại OS, xác minh rồi bấm "Đặt lại host key". Nếu không, có thể đang bị tấn công MITM.',
  SERVER_CREDENTIAL_MISSING: 'Sinh SSH key hoặc tải private key lên ở mục "SSH key".',
  SERVER_OPERATION_FAILED: 'Kết nối được nhưng lệnh đọc thông tin thất bại — xem log backend.',
  CONNECTION_TYPE_UNSUPPORTED: 'Kiểu kết nối này chưa được hỗ trợ.',
};

export function HealthCheckResult({ result }: { result: ServerHealthResult }) {
  if (result.reachable) {
    return (
      <Alert>
        <CircleCheck aria-hidden className="text-status-online" />
        <AlertTitle>Kết nối thành công ({result.latencyMs} ms)</AlertTitle>
        {result.hostKeyPinned ? (
          <AlertDescription className="grid gap-1">
            <span>Đã ghi nhận host key lần đầu:</span>
            <code className="text-xs break-all">{result.server.hostKeyFingerprint}</code>
            <span>Đối chiếu với kết quả chạy trên server:</span>
            <code className="text-xs break-all">
              ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
            </code>
          </AlertDescription>
        ) : null}
      </Alert>
    );
  }
  return (
    <Alert variant="destructive">
      <CircleX aria-hidden />
      <AlertTitle>{result.error?.message ?? 'Kết nối thất bại'}</AlertTitle>
      {result.error ? <AlertDescription>{REMEDIATION[result.error.code]}</AlertDescription> : null}
    </Alert>
  );
}
