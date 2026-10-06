import { Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { type CookieOptions, type Request, type Response } from 'express';

import { appConfig } from '../../config/app.config';

import { REFRESH_TOKEN_COOKIE } from './auth.constants';

/** Đọc/ghi refresh token cookie: httpOnly, SameSite=Strict, Secure ở production. */
@Injectable()
export class RefreshTokenCookieService {
  constructor(@Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>) {}

  read(request: Request): string | undefined {
    const cookies = request.cookies as Record<string, unknown> | undefined;
    const value = cookies?.[REFRESH_TOKEN_COOKIE.name];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }

  write(response: Response, refreshToken: string, expiresAt: Date): void {
    response.cookie(REFRESH_TOKEN_COOKIE.name, refreshToken, {
      ...this.baseOptions(),
      expires: expiresAt,
    });
  }

  clear(response: Response): void {
    response.clearCookie(REFRESH_TOKEN_COOKIE.name, this.baseOptions());
  }

  private baseOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.app.isProduction,
      sameSite: 'strict',
      path: REFRESH_TOKEN_COOKIE.path,
    };
  }
}
