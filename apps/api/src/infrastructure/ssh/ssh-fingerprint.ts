import { createHash } from 'node:crypto';

/** Định dạng giống `ssh-keygen -lf`: "SHA256:<base64 không padding>". */
export function computeSshFingerprint(publicKeyBlob: Buffer): string {
  return `SHA256:${createHash('sha256').update(publicKeyBlob).digest('base64').replace(/=+$/, '')}`;
}

export const SSH_FINGERPRINT_PATTERN = /^SHA256:[A-Za-z0-9+/]{43}$/;
