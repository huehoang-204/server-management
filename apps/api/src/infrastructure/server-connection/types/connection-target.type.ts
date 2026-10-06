export type ConnectionKind = 'LOCAL' | 'SSH';

/** Thông tin đủ để mở kết nối. Private key chỉ tồn tại trong memory, không log. */
export interface ConnectionTarget {
  serverId: string;
  kind: ConnectionKind;
  host: string;
  port: number;
  username: string | null;
  privateKey: string | null;
  passphrase: string | null;
  /** null → chấp nhận host key lần đầu (TOFU); service sẽ lưu fingerprint quan sát được. */
  pinnedHostKeyFingerprint: string | null;
  /** Đổi khi cấu hình server/credential đổi → pool bỏ kết nối cũ. */
  configVersion: string;
}

export interface ConnectionHealth {
  latencyMs: number;
  observedHostKeyFingerprint: string | null;
}
