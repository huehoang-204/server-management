export const ServerConnectionType = {
  SSH: 'SSH',
  /** Server chạy chính backend — lệnh thực thi trực tiếp, không qua SSH. */
  LOCAL: 'LOCAL',
  /** Dự phòng cho agent cài trên server (chưa hỗ trợ). */
  AGENT: 'AGENT',
} as const;
export type ServerConnectionType = (typeof ServerConnectionType)[keyof typeof ServerConnectionType];

export const ServerStatus = {
  UNKNOWN: 'UNKNOWN',
  ONLINE: 'ONLINE',
  DEGRADED: 'DEGRADED',
  OFFLINE: 'OFFLINE',
  MAINTENANCE: 'MAINTENANCE',
  DECOMMISSIONED: 'DECOMMISSIONED',
} as const;
export type ServerStatus = (typeof ServerStatus)[keyof typeof ServerStatus];

/** Tên server: chữ, số, dấu chấm, gạch dưới, gạch ngang; 2–64 ký tự. */
export const SERVER_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$/;
/** Tài khoản Linux dùng để giám sát (vd: sms-agent). */
export const LINUX_USERNAME_PATTERN = /^[a-z_][a-z0-9_-]{0,31}$/;

export interface ServerSystemInfo {
  osName: string | null;
  osVersion: string | null;
  kernelVersion: string | null;
  cpuCores: number | null;
  totalMemoryBytes: number | null;
  bootedAt: string | null;
}

export interface ServerSummary {
  id: string;
  name: string;
  hostname: string;
  ipAddress: string | null;
  connectionType: ServerConnectionType;
  status: ServerStatus;
  monitoringEnabled: boolean;
  lastSeenAt: string | null;
  system: ServerSystemInfo;
  location: string | null;
}

export interface ServerCredentialInfo {
  configured: boolean;
  /** Public key OpenSSH để cài vào authorized_keys của tài khoản giám sát. Không phải secret. */
  publicKey: string | null;
  publicKeyFingerprint: string | null;
  rotatedAt: string | null;
}

export interface ServerDetail extends ServerSummary {
  sshPort: number;
  sshUsername: string | null;
  hostKeyFingerprint: string | null;
  description: string | null;
  consecutiveFailures: number;
  credential: ServerCredentialInfo;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServerRequest {
  name: string;
  hostname: string;
  ipAddress?: string;
  connectionType: ServerConnectionType;
  sshPort?: number;
  sshUsername?: string;
  /** Tuỳ chọn: fingerprint host key đã xác minh ngoài kênh (SHA256:...). Bỏ trống → tin ở lần kết nối đầu. */
  hostKeyFingerprint?: string;
  description?: string;
  location?: string;
  monitoringEnabled?: boolean;
}

export type UpdateServerRequest = Partial<Omit<CreateServerRequest, 'connectionType'>>;

export interface UploadServerKeyRequest {
  /** Private key OpenSSH/PEM. Chỉ gửi lên, không bao giờ trả về. */
  privateKey: string;
  passphrase?: string;
}

export type ServerHealthErrorCode =
  | 'SERVER_UNREACHABLE'
  | 'SERVER_AUTH_FAILED'
  | 'HOST_KEY_MISMATCH'
  | 'SERVER_CREDENTIAL_MISSING'
  | 'SERVER_OPERATION_FAILED'
  | 'CONNECTION_TYPE_UNSUPPORTED';

export interface ServerHealthResult {
  reachable: boolean;
  checkedAt: string;
  latencyMs: number | null;
  error: { code: ServerHealthErrorCode; message: string } | null;
  /** true khi lần kiểm tra này ghi nhận host key lần đầu (trust on first use). */
  hostKeyPinned: boolean;
  server: ServerDetail;
}
