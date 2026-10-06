# API Design

> Base path: `/api` (Nginx → `127.0.0.1:4000`, NestJS `setGlobalPrefix('api')`). Phase 1 — Draft.

## 1. Quy ước

- JSON, `camelCase`, thời gian ISO-8601 UTC, dung lượng tính bằng byte (`number`).
- Mặc định mọi route yêu cầu access token (`Authorization: Bearer`). Route public ghi rõ.
- Phân trang: `?page=1&limit=20` (`limit` ≤ 100), lọc bằng query param có DTO validate, sắp xếp `?sort=createdAt:desc` theo allowlist cột.
- Response:

```json
{ "success": true, "data": {} }
{ "success": true, "data": [], "meta": { "page": 1, "limit": 20, "total": 100 } }
{ "success": false, "error": { "code": "SERVER_NOT_FOUND", "message": "Server không tồn tại", "details": [] } }
```

- **Data scope**: user không có `SERVER_MANAGE` chỉ thấy server có `ServerAccess` `ACTIVE` của chính mình (áp dụng ở service, không ở controller).
- Ngoại lệ format: `GET /api/health` (xem deployment.md §9).

## 2. Endpoint

### Health

| Method | Path      | Quyền                |
| ------ | --------- | -------------------- |
| GET    | `/health` | public, rate-limited |

### Auth

| Method | Path                           | Quyền                                   | Ghi chú                                 |
| ------ | ------------------------------ | --------------------------------------- | --------------------------------------- |
| POST   | `/auth/login`                  | public, rate limit 5/phút/IP            | trả `accessToken`, set cookie refresh   |
| POST   | `/auth/refresh`                | cookie, rate limit 30/phút              | rotate refresh token, trả `AuthSession` |
| POST   | `/auth/logout`                 | public (dùng refresh cookie)            | revoke family hiện tại, xoá cookie      |
| GET    | `/auth/me`                     | đăng nhập (kể cả khi phải đổi mật khẩu) | `CurrentUser`                           |
| POST   | `/auth/change-password`        | đăng nhập, rate limit 5/phút            | thu hồi mọi phiên cũ, trả phiên mới     |
| POST   | `/auth/password-reset/confirm` | public, rate limit                      | `{ token, newPassword }` — Phase 4      |

`AuthSession = { accessToken, expiresIn, user: CurrentUser }`. Refresh token **không** bao giờ nằm trong body — chỉ trong cookie `sms_refresh_token` (Path `/api/auth`).

### Users (`/admin/users` trên UI)

| Method | Path                                                      | Quyền                                                                                                         |
| ------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| GET    | `/users?page&limit&search&status&roleId&sortBy&sortOrder` | USER_VIEW — `sortBy`: createdAt, username, fullName, lastLoginAt                                              |
| GET    | `/users/:id`                                              | USER_VIEW                                                                                                     |
| POST   | `/users`                                                  | USER_CREATE — trả `{ user, passwordSetup: { url, expiresAt } }`; role được gán phải nằm trong quyền người tạo |
| PATCH  | `/users/:id`                                              | USER_UPDATE — chỉ `fullName`, `email` (username bất biến)                                                     |
| PATCH  | `/users/:id/role`                                         | PERMISSION_MANAGE                                                                                             |
| POST   | `/users/:id/disable`                                      | USER_DISABLE                                                                                                  |
| POST   | `/users/:id/enable`                                       | USER_DISABLE                                                                                                  |
| POST   | `/users/:id/archive`                                      | USER_DISABLE                                                                                                  |
| POST   | `/users/:id/password-reset`                               | USER_UPDATE, rate limit 10/phút — link 1 lần, vô hiệu link cũ                                                 |
| GET    | `/users/:id/server-access`                                | USER_VIEW — Phase 8                                                                                           |
| GET    | `/users/:id/activity`                                     | AUDIT_LOG_VIEW — Phase 10                                                                                     |

Luật quản trị (403 nếu vi phạm, có audit): không thao tác lên chính mình (trừ sửa hồ sơ), chỉ SUPER_ADMIN đụng tới SUPER_ADMIN, luôn còn ≥ 1 SUPER_ADMIN hoạt động. Chuyển trạng thái sai (vd: enable user đang ACTIVE) → 409 `INVALID_STATE_TRANSITION`.

### Roles & Permissions

| Method | Path                     | Quyền                                                                                                                                        |
| ------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/roles`                 | ROLE_VIEW                                                                                                                                    |
| GET    | `/roles/:id`             | ROLE_VIEW                                                                                                                                    |
| PUT    | `/roles/:id/permissions` | PERMISSION_MANAGE — body `{ permissionCodes }` (thay toàn bộ); SUPER_ADMIN và role của chính mình không sửa được; chỉ cấp thêm quyền mình có |
| GET    | `/permissions`           | ROLE_VIEW                                                                                                                                    |

### Servers

| Method | Path                               | Quyền                                                                                                                |
| ------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| GET    | `/servers?includeDecommissioned`   | SERVER_VIEW — không có SERVER_MANAGE: chỉ server được cấp quyền (ServerAccess ACTIVE)                                |
| GET    | `/servers/:id`                     | SERVER_VIEW — chi tiết kết nối (user SSH, host key, public key) chỉ trả cho SERVER_MANAGE; không có quyền xem → 404  |
| POST   | `/servers`                         | SERVER_MANAGE — `connectionType` SSH/LOCAL (tối đa 1 LOCAL); `hostKeyFingerprint` tuỳ chọn                           |
| PATCH  | `/servers/:id`                     | SERVER_MANAGE — không đổi `connectionType`; đổi trường kết nối → đóng kết nối cũ                                     |
| POST   | `/servers/:id/credential/generate` | SERVER_MANAGE — sinh ed25519 trên backend, trả public key (khuyến nghị)                                              |
| PUT    | `/servers/:id/credential`          | SERVER_MANAGE — `{ privateKey, passphrase? }`, write-only, không có GET                                              |
| POST   | `/servers/:id/host-key/reset`      | SERVER_MANAGE — xoá host key đã pin (server cài lại OS)                                                              |
| POST   | `/servers/:id/health-check`        | SERVER_MANAGE, rate limit 20/phút — luôn 200; lỗi kết nối nằm trong `{ reachable: false, error: { code, message } }` |
| POST   | `/servers/:id/decommission`        | SERVER_MANAGE — tắt giám sát, xoá SSH key khỏi DB, giữ lịch sử; không hoàn tác                                       |

### Monitoring

| Method | Path                                                                                   | Quyền          | Ghi chú                                    |
| ------ | -------------------------------------------------------------------------------------- | -------------- | ------------------------------------------ |
| GET    | `/servers/:id/metrics/latest`                                                          | SERVER_MONITOR | snapshot cuối (để render trước khi WS tới) |
| GET    | `/servers/:id/metrics/history?range=1h\|6h\|24h\|7d&metric=cpu\|memory\|disk\|network` | SERVER_MONITOR | đã bucket phía server                      |
| GET    | `/servers/:id/capacity`                                                                | SERVER_MONITOR | CPU/RAM/Disk còn trống                     |
| GET    | `/servers/:id/processes?user=`                                                         | SERVER_MANAGE  | top process                                |
| GET    | `/dashboard/overview`                                                                  | SERVER_VIEW    | tổng quan các server được phép xem         |

### Sessions & User usage

| Method | Path                                                    | Quyền                                           |
| ------ | ------------------------------------------------------- | ----------------------------------------------- |
| GET    | `/servers/:id/active-users`                             | SERVER_MONITOR                                  |
| GET    | `/servers/:id/sessions?status=&from=&to=`               | SERVER_MONITOR                                  |
| GET    | `/servers/:id/user-usage`                               | SERVER_MONITOR — tài nguyên hiện tại theo user  |
| GET    | `/servers/:id/user-usage/:linuxUsername/history?range=` | SERVER_MONITOR                                  |
| GET    | `/users/:id/usage-summary?from=&to=`                    | USER_VIEW — tổng thời gian sử dụng, theo server |

### Server Access

| Method | Path                                       | Quyền                                                 |
| ------ | ------------------------------------------ | ----------------------------------------------------- |
| GET    | `/server-access?serverId=&userId=&status=` | SERVER_ACCESS_VIEW                                    |
| POST   | `/server-access`                           | PERMISSION_MANAGE — grant                             |
| PATCH  | `/server-access/:id`                       | PERMISSION_MANAGE — quota, limit, hết hạn, public key |
| POST   | `/server-access/:id/revoke`                | PERMISSION_MANAGE                                     |
| POST   | `/server-access/:id/resync`                | PERMISSION_MANAGE — thử lại khi `FAILED`              |

### Cleanup

| Method | Path                          | Quyền                         | Ghi chú                                  |
| ------ | ----------------------------- | ----------------------------- | ---------------------------------------- |
| GET    | `/cleanup/categories`         | CLEANUP_VIEW                  | catalog + safety level                   |
| POST   | `/cleanup/scan`               | CLEANUP_VIEW                  | `{ serverId, categories[] }` → job       |
| GET    | `/cleanup/jobs?serverId=`     | CLEANUP_VIEW                  |                                          |
| GET    | `/cleanup/jobs/:id`           | CLEANUP_VIEW                  | preview + items                          |
| PATCH  | `/cleanup/jobs/:id/selection` | CLEANUP_EXECUTE               | `{ itemIds[] }` — DANGEROUS bị từ chối   |
| POST   | `/cleanup/jobs/:id/confirm`   | CLEANUP_EXECUTE               | `{ serverName }` phải khớp               |
| POST   | `/cleanup/jobs/:id/execute`   | CLEANUP_EXECUTE, rate-limited | chỉ khi `CONFIRMED` và scan chưa hết hạn |
| POST   | `/cleanup/jobs/:id/cancel`    | CLEANUP_EXECUTE               |                                          |

Không tồn tại endpoint nhận `command` hay `path` tự do.

### Alerts

| Method | Path                                  | Quyền             |
| ------ | ------------------------------------- | ----------------- |
| GET    | `/alerts?serverId=&status=&severity=` | ALERT_VIEW        |
| POST   | `/alerts/:id/acknowledge`             | ALERT_ACKNOWLEDGE |

### Audit Log

| Method | Path                                                                   | Quyền          |
| ------ | ---------------------------------------------------------------------- | -------------- |
| GET    | `/audit-logs?actorId=&action=&targetType=&serverId=&status=&from=&to=` | AUDIT_LOG_VIEW |

### Settings

| Method | Path                   | Quyền          |
| ------ | ---------------------- | -------------- |
| GET    | `/settings/thresholds` | đăng nhập      |
| GET    | `/settings/monitoring` | SYSTEM_SETTING |

## 3. WebSocket

- Path `/socket.io/` (Nginx → 4000), namespace `/realtime`, `auth: { token }`.
- Client → server: `server:subscribe { serverId }`, `server:unsubscribe { serverId }`. Server trả ack `{ ok, error? }`; kiểm tra `SERVER_MONITOR` + data scope.
- Server → client: `server.metrics`, `server.status`, `server.users`, `server.alerts`. Payload type ở `@sms/shared-types/realtime-events.ts`.
- Token hết hạn → server emit `auth.expired` và disconnect; client refresh rồi kết nối lại.

## 4. Mã lỗi chính

| Code                                                                                                                                                                                                                                                                 | HTTP |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `VALIDATION_FAILED`, `INVALID_CURRENT_PASSWORD`, `PASSWORD_RESET_TOKEN_INVALID`, `INVALID_SSH_KEY`                                                                                                                                                                   | 400  |
| `UNAUTHORIZED`, `TOKEN_EXPIRED` (client nên refresh), `INVALID_CREDENTIALS`                                                                                                                                                                                          | 401  |
| `FORBIDDEN`, `ACCOUNT_DISABLED`, `PASSWORD_CHANGE_REQUIRED`                                                                                                                                                                                                          | 403  |
| `USER_NOT_FOUND`, `ROLE_NOT_FOUND`, `SERVER_NOT_FOUND`, `ACCESS_NOT_FOUND`, `CLEANUP_JOB_NOT_FOUND`                                                                                                                                                                  | 404  |
| `USERNAME_TAKEN`, `EMAIL_TAKEN`, `INVALID_STATE_TRANSITION`, `SERVER_NAME_TAKEN`, `SERVER_DECOMMISSIONED`, `SERVER_CREDENTIAL_MISSING`, `ACCESS_ALREADY_GRANTED`, `LINUX_USERNAME_TAKEN`, `CLEANUP_INVALID_STATE`, `CLEANUP_SCAN_EXPIRED`, `CLEANUP_ALREADY_RUNNING` | 409  |
| `CLEANUP_ITEM_NOT_ALLOWED`                                                                                                                                                                                                                                           | 422  |
| `RATE_LIMITED`                                                                                                                                                                                                                                                       | 429  |
| `SERVER_UNREACHABLE`, `SERVER_OPERATION_FAILED`, `HOST_KEY_MISMATCH`, `SERVER_AUTH_FAILED`                                                                                                                                                                           | 502  |
| `INTERNAL_ERROR`                                                                                                                                                                                                                                                     | 500  |
