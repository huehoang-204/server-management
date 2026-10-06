import { Injectable } from '@nestjs/common';
import { utils } from 'ssh2';

import { computeSshFingerprint } from './ssh-fingerprint';

export interface SshKeyMaterial {
  privateKey: string;
  passphrase: string | null;
  /** Dạng một dòng OpenSSH ("ssh-ed25519 AAAA... comment") để cài vào authorized_keys. */
  publicKey: string;
  fingerprint: string;
}

export class InvalidSshKeyError extends Error {}

const KEY_COMMENT = 'server-management';
const MAX_PRIVATE_KEY_LENGTH = 16 * 1024;

@Injectable()
export class SshKeyService {
  /** Sinh cặp khoá ed25519 ngay trên backend → private key không bao giờ rời hệ thống. */
  generate(): SshKeyMaterial {
    const pair = utils.generateKeyPairSync('ed25519', { comment: KEY_COMMENT });
    return this.inspect(pair.private, null);
  }

  /** Kiểm tra key do admin tải lên: phải là private key hợp lệ (và đúng passphrase nếu có). */
  inspect(privateKey: string, passphrase: string | null): SshKeyMaterial {
    if (privateKey.length > MAX_PRIVATE_KEY_LENGTH) throw new InvalidSshKeyError('Key quá dài');
    const parsed = utils.parseKey(privateKey, passphrase ?? undefined);
    const key = Array.isArray(parsed) ? parsed[0] : parsed;
    if (!key || key instanceof Error || !key.isPrivateKey()) {
      throw new InvalidSshKeyError('Không phải private key hợp lệ hoặc sai passphrase');
    }
    const publicBlob = key.getPublicSSH();
    return {
      privateKey,
      passphrase,
      publicKey: `${key.type} ${publicBlob.toString('base64')} ${KEY_COMMENT}`,
      fingerprint: computeSshFingerprint(publicBlob),
    };
  }
}
