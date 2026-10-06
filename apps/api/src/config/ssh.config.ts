import { registerAs } from '@nestjs/config';

import { parseDurationToSeconds } from './duration';

export const sshConfig = registerAs('ssh', () => ({
  connectTimeoutMs: parseDurationToSeconds(process.env.SSH_CONNECT_TIMEOUT ?? '10s') * 1000,
  commandTimeoutMs: parseDurationToSeconds(process.env.SSH_COMMAND_TIMEOUT ?? '30s') * 1000,
}));
