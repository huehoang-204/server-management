import {
  type ApiResponse,
  type ApiSuccessResponse,
  ErrorCode,
  type PaginatedResult,
} from '@sms/shared-types';

import { API_BASE_PATH } from '@/config/api';
import { useAuthStore } from '@/stores/auth.store';

import { ApiError } from './api-error';
import { refreshSession } from './session-refresh';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  /** false cho endpoint không cần access token (login). */
  authenticated?: boolean;
  signal?: AbortSignal;
}

const SESSION_EXPIRED_CODES: ReadonlySet<string> = new Set([
  ErrorCode.TOKEN_EXPIRED,
  ErrorCode.UNAUTHORIZED,
]);

function buildHeaders(options: RequestOptions): Headers {
  const headers = new Headers({ Accept: 'application/json' });
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const accessToken = useAuthStore.getState().accessToken;
  if (options.authenticated !== false && accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return headers;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  try {
    return await fetch(`${API_BASE_PATH}${path}`, {
      method: options.method ?? 'GET',
      headers: buildHeaders(options),
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: 'same-origin',
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw ApiError.network();
  }
}

async function parse<T>(response: Response): Promise<ApiResponse<T>> {
  try {
    return (await response.json()) as ApiResponse<T>;
  } catch {
    return {
      success: false,
      error: { code: ErrorCode.INTERNAL_ERROR, message: 'Phản hồi không hợp lệ từ máy chủ' },
    };
  }
}

/**
 * Gửi request và trả về envelope thành công. Access token hết hạn → refresh một lần rồi gửi lại;
 * refresh thất bại → xoá phiên (AuthGuard sẽ chuyển về trang đăng nhập).
 */
async function requestEnvelope<T>(
  path: string,
  options: RequestOptions,
): Promise<ApiSuccessResponse<T>> {
  let response = await send(path, options);
  let body = await parse<T>(response);

  const canRetryWithRefresh =
    options.authenticated !== false &&
    response.status === 401 &&
    !body.success &&
    SESSION_EXPIRED_CODES.has(body.error.code);

  if (canRetryWithRefresh) {
    const refreshed = await refreshSession();
    if (!refreshed) {
      throw new ApiError(ErrorCode.UNAUTHORIZED, 'Phiên đăng nhập đã hết hạn', 401);
    }
    response = await send(path, options);
    body = await parse<T>(response);
  }

  if (!body.success) {
    throw new ApiError(body.error.code, body.error.message, response.status, body.error.details);
  }
  return body;
}

/** Gọi API, trả về `data`. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await requestEnvelope<T>(path, options)).data;
}

/** Gọi endpoint có phân trang, trả về `{ items, meta }`. */
export async function apiRequestPage<T>(
  path: string,
  options: RequestOptions = {},
): Promise<PaginatedResult<T>> {
  const body = await requestEnvelope<T[]>(path, options);
  if (!body.meta) {
    throw new ApiError(ErrorCode.INTERNAL_ERROR, 'Thiếu thông tin phân trang từ máy chủ', 200);
  }
  return { items: body.data, meta: body.meta };
}
