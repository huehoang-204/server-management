import { type Request } from 'express';

import { type RequestMeta } from '../types/request-meta.type';

const MAX_USER_AGENT_LENGTH = 512;

/** IP thật lấy từ req.ip (main.ts đặt trust proxy = loopback cho Nginx). */
export function extractRequestMeta(request: Request): RequestMeta {
  const userAgent = request.get('user-agent');
  return {
    ipAddress: request.ip ?? null,
    userAgent: userAgent ? userAgent.slice(0, MAX_USER_AGENT_LENGTH) : null,
  };
}
