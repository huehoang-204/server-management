import { createHash } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { ErrorCode, ServerConnectionType } from '@sms/shared-types';

import { DomainException } from '../../common/exceptions/domain.exception';
import { SecretCipherService } from '../../infrastructure/crypto/secret-cipher.service';
import { type ConnectionTarget } from '../../infrastructure/server-connection/types/connection-target.type';
import {
  InvalidSshKeyError,
  SshKeyService,
  type SshKeyMaterial,
} from '../../infrastructure/ssh/ssh-key.service';

import { type ServerWithCredentialMetadata, ServersRepository } from './servers.repository';

/** Nội dung được mã hoá trong ServerCredential.encryptedSecret. */
interface CredentialPayload {
  privateKey: string;
  passphrase: string | null;
}

/**
 * Vòng đời SSH key của server: sinh/tải lên, mã hoá lưu DB, giải mã khi mở kết nối.
 * Private key chỉ tồn tại plaintext trong memory của lần kết nối — không log, không trả về.
 */
@Injectable()
export class ServerCredentialService {
  constructor(
    private readonly servers: ServersRepository,
    private readonly cipher: SecretCipherService,
    private readonly sshKeys: SshKeyService,
  ) {}

  async generate(serverId: string): Promise<SshKeyMaterial> {
    const material = this.sshKeys.generate();
    await this.store(serverId, material);
    return material;
  }

  async upload(
    serverId: string,
    privateKey: string,
    passphrase: string | null,
  ): Promise<SshKeyMaterial> {
    let material: SshKeyMaterial;
    try {
      material = this.sshKeys.inspect(privateKey, passphrase);
    } catch (error) {
      if (error instanceof InvalidSshKeyError) throw new DomainException(ErrorCode.INVALID_SSH_KEY);
      throw error;
    }
    await this.store(serverId, material);
    return material;
  }

  async buildConnectionTarget(server: ServerWithCredentialMetadata): Promise<ConnectionTarget> {
    const base = {
      serverId: server.id,
      host: server.ipAddress ?? server.hostname,
      port: server.sshPort,
      username: server.sshUsername,
      pinnedHostKeyFingerprint: server.hostKeyFingerprint,
      configVersion: this.configVersion(server),
    };
    if (server.connectionType === ServerConnectionType.LOCAL) {
      return { ...base, kind: 'LOCAL', privateKey: null, passphrase: null };
    }

    const stored = await this.servers.findStoredCredential(server.id);
    if (!stored) throw new DomainException(ErrorCode.SERVER_CREDENTIAL_MISSING);
    const payload = JSON.parse(
      this.cipher.decrypt({
        ciphertext: Buffer.from(stored.encryptedSecret),
        iv: Buffer.from(stored.iv),
        authTag: Buffer.from(stored.authTag),
        keyVersion: stored.keyVersion,
      }),
    ) as CredentialPayload;
    return { ...base, kind: 'SSH', privateKey: payload.privateKey, passphrase: payload.passphrase };
  }

  /** Chỉ phụ thuộc trường ảnh hưởng tới kết nối — cập nhật lastSeenAt không làm pool mở lại SSH. */
  private configVersion(server: ServerWithCredentialMetadata): string {
    const relevant = [
      server.connectionType,
      server.ipAddress ?? server.hostname,
      server.sshPort,
      server.sshUsername,
      server.hostKeyFingerprint,
      server.credential?.rotatedAt?.toISOString(),
    ].join('|');
    return createHash('sha256').update(relevant).digest('hex');
  }

  private async store(serverId: string, material: SshKeyMaterial): Promise<void> {
    const payload: CredentialPayload = {
      privateKey: material.privateKey,
      passphrase: material.passphrase,
    };
    const encrypted = this.cipher.encrypt(JSON.stringify(payload));
    await this.servers.saveCredential(serverId, {
      encryptedSecret: encrypted.ciphertext,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
      keyVersion: encrypted.keyVersion,
      publicKey: material.publicKey,
      publicKeyFingerprint: material.fingerprint,
    });
  }
}
