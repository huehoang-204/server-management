import { execFile, type ExecFileException } from 'node:child_process';

import { type CommandOutput } from '../../linux/operations/allowed-operation.interface';
import { BaseServerConnection, MAX_COMMAND_OUTPUT_BYTES } from '../base-server-connection';
import { ServerConnectionError } from '../server-connection.error';

/** Môi trường tối thiểu, locale C để output ổn định cho parser. Không kế thừa secret từ process.env. */
const COMMAND_ENV = {
  PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
  LC_ALL: 'C',
};

/**
 * Chạy lệnh trên chính máy chạy backend bằng execFile (không qua shell), với quyền của
 * user chạy API. Dùng cho server LOCAL — không cần SSH.
 */
export class LocalConnection extends BaseServerConnection {
  async connect(): Promise<void> {}

  async disconnect(): Promise<void> {}

  protected observedHostKeyFingerprint(): string | null {
    return null;
  }

  protected runCommand(argv: readonly string[], timeoutMs: number): Promise<CommandOutput> {
    const [file, ...args] = argv;
    if (!file) return Promise.reject(new ServerConnectionError('COMMAND_FAILED', 'argv rỗng'));

    return new Promise((resolve, reject) => {
      execFile(
        file,
        args,
        {
          timeout: timeoutMs,
          killSignal: 'SIGKILL',
          maxBuffer: MAX_COMMAND_OUTPUT_BYTES,
          env: COMMAND_ENV,
        },
        (error: ExecFileException | null, stdout: string, stderr: string) => {
          if (!error) return resolve({ stdout, stderr, exitCode: 0 });
          if (error.killed) {
            return reject(new ServerConnectionError('TIMEOUT', `Lệnh quá ${timeoutMs}ms`));
          }
          if (error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
            return reject(new ServerConnectionError('OUTPUT_TOO_LARGE', 'Output vượt giới hạn'));
          }
          if (typeof error.code === 'number')
            return resolve({ stdout, stderr, exitCode: error.code });
          reject(
            new ServerConnectionError(
              'COMMAND_FAILED',
              `Không chạy được lệnh ${file}`,
              error.message,
            ),
          );
        },
      );
    });
  }
}
