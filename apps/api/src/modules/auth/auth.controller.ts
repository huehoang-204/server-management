import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { type AuthSession, type CurrentUser as CurrentUserDto } from '@sms/shared-types';
import { type Request, type Response } from 'express';

import { AllowPendingPasswordChange } from '../../common/decorators/allow-pending-password-change.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { RequestMeta } from '../../common/decorators/request-meta.decorator';
import { type AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { type RequestMeta as RequestMetaValue } from '../../common/types/request-meta.type';

import { AUTH_THROTTLE } from './auth.constants';
import { AuthService } from './auth.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenCookieService } from './refresh-token-cookie.service';
import { type IssuedSession } from './session.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly refreshCookie: RefreshTokenCookieService,
  ) {}

  @Public()
  @Throttle(AUTH_THROTTLE.login)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() credentials: LoginDto,
    @RequestMeta() meta: RequestMetaValue,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSession> {
    return this.respondWithSession(response, await this.authService.login(credentials, meta));
  }

  @Public()
  @Throttle(AUTH_THROTTLE.refresh)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @RequestMeta() meta: RequestMetaValue,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSession> {
    try {
      const issued = await this.authService.refresh(this.refreshCookie.read(request), meta);
      return this.respondWithSession(response, issued);
    } catch (error) {
      this.refreshCookie.clear(response);
      throw error;
    }
  }

  /** Public: access token có thể đã hết hạn lúc logout; phiên được xác định qua refresh cookie. */
  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: Request,
    @RequestMeta() meta: RequestMetaValue,
    @Res({ passthrough: true }) response: Response,
  ): Promise<null> {
    await this.authService.logout(this.refreshCookie.read(request), meta);
    this.refreshCookie.clear(response);
    return null;
  }

  @AllowPendingPasswordChange()
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser): Promise<CurrentUserDto> {
    return this.authService.getCurrentUser(user.id);
  }

  @AllowPendingPasswordChange()
  @Throttle(AUTH_THROTTLE.changePassword)
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() request: ChangePasswordDto,
    @RequestMeta() meta: RequestMetaValue,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSession> {
    const issued = await this.authService.changePassword(user.id, request, meta);
    return this.respondWithSession(response, issued);
  }

  private respondWithSession(response: Response, issued: IssuedSession): AuthSession {
    this.refreshCookie.write(response, issued.refreshToken, issued.refreshTokenExpiresAt);
    return issued.session;
  }
}
