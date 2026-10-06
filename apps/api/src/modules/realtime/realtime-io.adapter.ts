import { type INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { type Server, type ServerOptions } from 'socket.io';

/** CORS của Socket.IO lấy từ cấu hình (không hardcode trong decorator). */
export class RealtimeIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly allowedOrigin: string,
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    return super.createIOServer(port, {
      ...options,
      cors: { origin: this.allowedOrigin, credentials: true },
      // Payload realtime nhỏ; chặn client gửi message lớn.
      maxHttpBufferSize: 64 * 1024,
    }) as Server;
  }
}
