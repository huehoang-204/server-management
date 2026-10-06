import { type AuthenticatedUser } from './authenticated-user.type';
import { type RequestMeta } from './request-meta.type';

/** Ai thực hiện thao tác và từ đâu — truyền xuống service để kiểm tra quyền và ghi audit. */
export interface ActionContext {
  actor: AuthenticatedUser;
  meta: RequestMeta;
}
