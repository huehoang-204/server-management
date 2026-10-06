import {
  type AuthSession,
  type ChangePasswordRequest,
  type CurrentUser,
  type LoginRequest,
} from '@sms/shared-types';

import { apiRequest } from '@/services/http-client';

export function login(credentials: LoginRequest): Promise<AuthSession> {
  return apiRequest<AuthSession>('/auth/login', {
    method: 'POST',
    body: credentials,
    authenticated: false,
  });
}

/** Phiên được xác định qua refresh cookie nên không cần access token. */
export function logout(): Promise<null> {
  return apiRequest<null>('/auth/logout', { method: 'POST', authenticated: false });
}

export function changePassword(request: ChangePasswordRequest): Promise<AuthSession> {
  return apiRequest<AuthSession>('/auth/change-password', { method: 'POST', body: request });
}

export function fetchCurrentUser(): Promise<CurrentUser> {
  return apiRequest<CurrentUser>('/auth/me');
}
