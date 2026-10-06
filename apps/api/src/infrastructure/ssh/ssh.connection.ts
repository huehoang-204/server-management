import { Client, type ClientChannel, type ConnectConfig } from 'ssh2';

import { type CommandOutput } from '../linux/operations/allowed-operation.interface';
import { type OperationRegistry } from '../linux/operations/operation.registry';
import {
  BaseServerConnection,
  MAX_COMMAND_OUTPUT_BYTES,
} from '../server-connection/base-server-connection';
import { ServerConnectionError } from '../server-connection/server-connection.error';
import { type ConnectionTarget } from '../server-connection/types/connection-target.type';

import { joinShellCommand } from './shell-quote';
import { computeSshFingerprint } from './ssh-fingerprint';

const KEEPALIVE_INTERVAL_MS = 15_000;
const NETWORK_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ECONNRESET',
  'EAI_AGAIN',
]);

export interface SshConnectionOptions {
  connectTimeoutMs: number;
  commandTimeoutMs: number;
}

/**
 * Một kết nối SSH dùng lại cho nhiều lệnh (mỗi lệnh một channel exec).
 * Host key được pin: fingerprint khác giá trị đã lưu → từ chối kết nối.
 */
export class SshConnection extends BaseServerConnection {
  private client: Client | null = null;
  private connecting: Promise<void> | null = null;
  private observedFingerprint: string | null = null;

  constructor(
    registry: OperationRegistry,
    private readonly target: ConnectionTarget,
    private readonly options: SshConnectionOptions,
  ) {
    super(registry, options.commandTimeoutMs);
  }

  connect(): Promise<void> {
    if (this.client) return Promise.resolve();
    this.connecting ??= this.openClient().finally(() => {
      this.connecting = null;
    });
    return this.connecting;
  }

  async disconnect(): Promise<void> {
    this.client?.end();
    this.client = null;
  }

  protected observedHostKeyFingerprint(): string | null {
    return this.observedFingerprint;
  }

  protected async runCommand(argv: readonly string[], timeoutMs: number): Promise<CommandOutput> {
    await this.connect();
    const client = this.client;
    if (!client) throw new ServerConnectionError('UNREACHABLE', 'Mất kết nối SSH');
    // Locale C để output ổn định cho parser (sshd thường không nhận biến env từ client).
    const command = joinShellCommand(['env', 'LC_ALL=C', ...argv]);

    return new Promise((resolve, reject) => {
      client.exec(command, (error, channel) => {
        if (error) {
          reject(
            new ServerConnectionError('COMMAND_FAILED', 'Không mở được channel SSH', error.message),
          );
          return;
        }
        this.collectOutput(channel, timeoutMs).then(resolve, reject);
      });
    });
  }

  private collectOutput(channel: ClientChannel, timeoutMs: number): Promise<CommandOutput> {
    return new Promise((resolve, reject) => {
      const stdout: Buffer[] = [];
      const stderr: Buffer[] = [];
      let totalBytes = 0;
      let settled = false;
      const finish = (action: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        action();
      };
      const append = (target: Buffer[]) => (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes > MAX_COMMAND_OUTPUT_BYTES) {
          channel.close();
          finish(() =>
            reject(new ServerConnectionError('OUTPUT_TOO_LARGE', 'Output vượt giới hạn')),
          );
          return;
        }
        target.push(chunk);
      };
      const timer = setTimeout(() => {
        channel.signal('KILL');
        channel.close();
        finish(() => reject(new ServerConnectionError('TIMEOUT', `Lệnh quá ${timeoutMs}ms`)));
      }, timeoutMs);

      channel.on('data', append(stdout));
      channel.stderr.on('data', append(stderr));
      channel.on('close', (exitCode: number | null) =>
        finish(() =>
          resolve({
            stdout: Buffer.concat(stdout).toString('utf8'),
            stderr: Buffer.concat(stderr).toString('utf8'),
            exitCode: exitCode ?? -1,
          }),
        ),
      );
    });
  }

  private openClient(): Promise<void> {
    if (!this.target.username || !this.target.privateKey) {
      return Promise.reject(
        new ServerConnectionError('AUTH_FAILED', 'Thiếu username hoặc SSH key'),
      );
    }
    let hostKeyMismatch = false;
    const client = new Client();
    const config: ConnectConfig = {
      host: this.target.host,
      port: this.target.port,
      username: this.target.username,
      privateKey: this.target.privateKey,
      passphrase: this.target.passphrase ?? undefined,
      readyTimeout: this.options.connectTimeoutMs,
      keepaliveInterval: KEEPALIVE_INTERVAL_MS,
      hostVerifier: (hostKey: Buffer) => {
        this.observedFingerprint = computeSshFingerprint(hostKey);
        const pinned = this.target.pinnedHostKeyFingerprint;
        hostKeyMismatch = pinned !== null && pinned !== this.observedFingerprint;
        return !hostKeyMismatch;
      },
    };

    return new Promise((resolve, reject) => {
      client.once('ready', () => {
        this.client = client;
        client.on('close', () => {
          if (this.client === client) this.client = null;
        });
        resolve();
      });
      client.once('error', (error: Error & { level?: string; code?: string }) => {
        client.end();
        reject(this.toConnectionError(error, hostKeyMismatch));
      });
      client.connect(config);
    });
  }

  private toConnectionError(
    error: Error & { level?: string; code?: string },
    hostKeyMismatch: boolean,
  ): ServerConnectionError {
    if (hostKeyMismatch) {
      return new ServerConnectionError(
        'HOST_KEY_MISMATCH',
        `Host key ${this.observedFingerprint ?? '?'} khác giá trị đã lưu`,
      );
    }
    if (error.level === 'client-authentication') {
      return new ServerConnectionError('AUTH_FAILED', 'Server từ chối SSH key', error.message);
    }
    if (error.level === 'client-timeout') {
      return new ServerConnectionError('TIMEOUT', 'Hết thời gian chờ kết nối SSH', error.message);
    }
    if (error.code && NETWORK_ERROR_CODES.has(error.code)) {
      return new ServerConnectionError(
        'UNREACHABLE',
        `Không kết nối được (${error.code})`,
        error.message,
      );
    }
    return new ServerConnectionError('UNREACHABLE', 'Kết nối SSH thất bại', error.message);
  }
}
