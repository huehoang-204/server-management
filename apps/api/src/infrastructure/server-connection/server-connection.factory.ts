import { Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';

import { sshConfig } from '../../config/ssh.config';
import { OperationRegistry } from '../linux/operations/operation.registry';
import { SshConnection } from '../ssh/ssh.connection';

import { LocalConnection } from './local/local.connection';
import { type ServerConnection } from './server-connection.interface';
import { type ConnectionTarget } from './types/connection-target.type';

@Injectable()
export class ServerConnectionFactory {
  constructor(
    private readonly registry: OperationRegistry,
    @Inject(sshConfig.KEY) private readonly ssh: ConfigType<typeof sshConfig>,
  ) {}

  create(target: ConnectionTarget): ServerConnection {
    switch (target.kind) {
      case 'LOCAL':
        return new LocalConnection(this.registry, this.ssh.commandTimeoutMs);
      case 'SSH':
        return new SshConnection(this.registry, target, {
          connectTimeoutMs: this.ssh.connectTimeoutMs,
          commandTimeoutMs: this.ssh.commandTimeoutMs,
        });
    }
  }
}
