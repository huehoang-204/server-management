# Deployment — Ubuntu Server (không Docker)

> Stack: **Node.js LTS + PostgreSQL + Nginx + PM2 + Git**, cài trực tiếp trên Ubuntu.
> Không Dockerfile, không docker-compose, không Kubernetes, không container.

---

## 1. Topology

```
Internet
   │  443 (80 → redirect 443)
   ▼
Nginx  (TLS, reverse proxy, WebSocket upgrade)
   ├── /            → 127.0.0.1:3000   server-management-web  (Next.js, PM2)
   ├── /api/        → 127.0.0.1:4000   server-management-api  (NestJS, PM2)
   └── /socket.io/  → 127.0.0.1:4000   (Socket.IO, cùng process API)
                          │
                          └── 127.0.0.1:5432  PostgreSQL (db: server_management)
```

| Port     | Bind      | Mở ra Internet    |
| -------- | --------- | ----------------- |
| 22       | 0.0.0.0   | có (SSH quản trị) |
| 80 / 443 | 0.0.0.0   | có (Nginx)        |
| 3000     | 127.0.0.1 | **không**         |
| 4000     | 127.0.0.1 | **không**         |
| 5432     | 127.0.0.1 | **không**         |

Bảo vệ hai lớp: process tự bind `127.0.0.1` **và** firewall (`ufw default deny incoming; ufw allow 22,80,443/tcp`).

---

## 2. Thư mục production (vị trí duy nhất)

Chọn **`/opt/server-management`**, dùng nhất quán trong mọi script.

```
/opt/server-management/          owner: sms:sms  (system user riêng, không root)
├── apps/
│   ├── web/                     .next/ (build output)
│   └── api/                     dist/ (build output), prisma/
├── packages/
├── scripts/
├── logs/                        PM2 log — git-ignored
├── backups/                     pg_dump — git-ignored, chmod 700
├── ecosystem.config.js
├── package.json
└── .env                         chmod 600, owner sms — KHÔNG commit
```

- PM2 chạy dưới user `sms`, không phải root: `pm2 startup systemd -u sms --hp /home/sms`.
- `logs/` và `backups/` nằm trong `.gitignore`; nên copy backup ra máy khác định kỳ.

---

## 3. Process management — PM2

`ecosystem.config.js` (root) khai báo 2 process:

| Name                    | Script                                                       | cwd        | Env                   |
| ----------------------- | ------------------------------------------------------------ | ---------- | --------------------- |
| `server-management-api` | `apps/api/dist/main.js`                                      | `apps/api` | `NODE_ENV=production` |
| `server-management-web` | `node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000` | `apps/web` | `NODE_ENV=production` |

Cấu hình chung: `instances: 1` (scheduler monitoring và Socket.IO giữ state trong memory — **không** chạy cluster mode khi chưa có Redis adapter), `max_memory_restart`, `out_file`/`error_file` trỏ vào `logs/api-out.log`, `logs/api-error.log`, `logs/web-out.log`, `logs/web-error.log`, `time: true`.

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u sms --hp /home/sms   # chạy lệnh sudo mà PM2 in ra
pm2 list | pm2 logs | pm2 restart server-management-api
```

Log rotation:

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 50M
pm2 set pm2-logrotate:retain 14
pm2 set pm2-logrotate:compress true
```

---

## 4. Nginx

Template: `scripts/deploy/nginx/server-management.conf`. Các điểm bắt buộc:

```nginx
map $http_upgrade $connection_upgrade { default upgrade; '' close; }

server {
    listen 443 ssl http2;
    server_name server.example.com;
    # ssl_certificate / ssl_certificate_key: certbot hoặc CA nội bộ của Lab

    client_max_body_size 1m;
    add_header Strict-Transport-Security "max-age=31536000" always;

    location /api/ {
        proxy_pass http://127.0.0.1:4000;          # KHÔNG có "/" cuối → giữ prefix /api
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 75s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;      # Next.js HMR không dùng ở prod, nhưng vô hại
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
server { listen 80; server_name server.example.com; return 301 https://$host$request_uri; }
```

Hệ quả cho code:

- NestJS: `app.setGlobalPrefix('api')`, `listen(APP_PORT, APP_HOST)`, `trust proxy = loopback` → IP trong AuditLog và rate limit là IP thật của client, không phải `127.0.0.1`.
- Frontend gọi API bằng đường dẫn tương đối `/api/...` → same-origin, refresh cookie `Secure; SameSite=Strict` hoạt động; không cần biến `NEXT_PUBLIC_API_URL`.
- Development không có Nginx: `next.config.ts` rewrite `/api/*` và `/socket.io/*` → `localhost:4000` để giữ cùng hành vi.

---

## 5. PostgreSQL

Cài trực tiếp (`apt install postgresql`), `listen_addresses = 'localhost'`, `pg_hba.conf` chỉ `scram-sha-256` cho `127.0.0.1/32`.

Tách 2 role, **không role nào là superuser**:

| Role                      | Dùng khi                                  | Quyền                                                                                  |
| ------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------- |
| `server_management_owner` | `prisma migrate deploy` trong `deploy.sh` | owner schema `app`, tạo/sửa bảng                                                       |
| `server_management_app`   | runtime của API                           | `CONNECT`, `USAGE` schema, `SELECT/INSERT/UPDATE/DELETE` bảng, `USAGE/SELECT` sequence |

```sql
-- scripts/deploy/postgres/create-app-role.sql (chạy 1 lần bằng tài khoản postgres)
CREATE ROLE server_management_owner LOGIN PASSWORD :'owner_password';
CREATE ROLE server_management_app   LOGIN PASSWORD :'app_password';
CREATE DATABASE server_management OWNER server_management_owner;
\c server_management
REVOKE ALL ON DATABASE server_management FROM PUBLIC;
GRANT CONNECT ON DATABASE server_management TO server_management_app;
CREATE SCHEMA app AUTHORIZATION server_management_owner;
GRANT USAGE ON SCHEMA app TO server_management_app;
ALTER DEFAULT PRIVILEGES FOR ROLE server_management_owner IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO server_management_app;
ALTER DEFAULT PRIVILEGES FOR ROLE server_management_owner IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO server_management_app;
```

Password được truyền vào qua `psql -v`, không nằm trong file SQL.
Script cũng đặt `ALTER DATABASE server_management SET timezone TO 'UTC'` — bắt buộc vì Prisma gửi thời gian dạng UTC không kèm offset (xem database-design.md §1).
Bảng `AuditLog`: migration thêm `REVOKE UPDATE, DELETE ON app."AuditLog" FROM server_management_app` → append-only ở mức DB.

`.env`:

```
DATABASE_URL=postgresql://server_management_app:***@127.0.0.1:5432/server_management?schema=app
MIGRATION_DATABASE_URL=postgresql://server_management_owner:***@127.0.0.1:5432/server_management?schema=app
```

---

## 6. Environment

Một file `/opt/server-management/.env` (chmod 600). API đọc qua `@nestjs/config` + validate schema lúc khởi động; thiếu biến bắt buộc → không start. Frontend **không** chứa secret.

```env
NODE_ENV=production
APP_HOST=127.0.0.1
APP_PORT=4000
WEB_PORT=3000
FRONTEND_URL=https://server.example.com

DATABASE_URL=
MIGRATION_DATABASE_URL=

JWT_SECRET=
JWT_REFRESH_SECRET=
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=7d
PASSWORD_RESET_TTL=24h          # hiệu lực link đặt mật khẩu do admin tạo
ENCRYPTION_KEY=                 # 32 byte base64 — mã hoá SSH credential trong DB

SERVER_MONITOR_INTERVAL=5000
METRIC_PERSIST_INTERVAL=60000
METRIC_RETENTION_DAYS=30
SERVER_OFFLINE_AFTER_FAILURES=3
USER_ACTIVE_CPU_PERCENT=10      # % của một core
USER_ACTIVE_RSS_MB=256
MONITORING_ENABLED=true
ALERT_CPU_WARNING=80            # + _CRITICAL; tương tự ALERT_MEMORY_*, ALERT_DISK_*, ALERT_GPU_MEMORY_*

LOG_DIR=/opt/server-management/logs
BACKUP_DIR=/opt/server-management/backups
BACKUP_RETENTION_DAYS=14
HEALTH_CHECK_URL=http://127.0.0.1:4000/api/health
```

`scripts/dev/generate-secrets.sh` sinh `JWT_*`, `ENCRYPTION_KEY` bằng `openssl rand`.

---

## 7. Deployment workflow — `scripts/deploy.sh`

```
Developer → Git repo → git pull → npm ci → backup DB → prisma generate
   → prisma migrate deploy → build api → build web → pm2 reload → health check
```

| Bước | Lệnh                                                                              | Ghi chú                                |
| ---- | --------------------------------------------------------------------------------- | -------------------------------------- |
| 0    | kiểm tra chạy bằng user `sms`, đang ở `/opt/server-management`, working tree sạch | dừng nếu sai                           |
| 1    | `git pull --ff-only`                                                              | không merge/force                      |
| 2    | `npm ci`                                                                          | theo `package-lock.json`               |
| 3    | `scripts/backup-db.sh`                                                            | backup **trước** migration             |
| 4    | `npm run prisma:generate -w apps/api`                                             |                                        |
| 5    | `DATABASE_URL=$MIGRATION_DATABASE_URL npx prisma migrate deploy`                  | **chỉ** `migrate deploy`               |
| 6    | `npm run build -w apps/api`                                                       |                                        |
| 7    | `npm run build -w apps/web`                                                       |                                        |
| 8    | `pm2 reload ecosystem.config.js --update-env`                                     | API rồi Web                            |
| 9    | `scripts/health-check.sh` (retry 10 × 3s)                                         | fail → exit ≠ 0, in hướng dẫn rollback |

`set -euo pipefail`; bất kỳ bước nào lỗi thì dừng, không restart process đang chạy.
**Cấm** trong mọi script: `prisma migrate reset`, `prisma db push --accept-data-loss`, `DROP DATABASE`, xoá thư mục `backups/`.

Rollback: `git checkout <tag trước>` → build → `pm2 reload`. Migration không tự rollback; nếu migration hỏng dữ liệu → `restore-db.sh` từ backup bước 3.

---

## 8. Backup

| Script                         | Việc                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `scripts/backup-db.sh`         | `pg_dump -Fc` → `backups/server_management_YYYYmmdd_HHMMSS.dump`, chmod 600, xoá bản cũ hơn `BACKUP_RETENTION_DAYS` |
| `scripts/restore-db.sh <file>` | hỏi xác nhận (gõ tên DB), dừng API, `pg_restore --clean --if-exists`, start API, health check                       |

Cron (user `sms`): `30 2 * * * /opt/server-management/scripts/backup-db.sh >> /opt/server-management/logs/backup.log 2>&1`.
Backup không bao giờ nằm trong Git repo.

---

## 9. Health check

`GET /api/health` (public, không lộ thông tin nhạy cảm, rate-limited):

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-10-06T08:00:00.000Z",
  "checks": {
    "api": "up",
    "database": "up",
    "monitoring": "up",
    "websocket": "up",
    "serverConnections": { "online": 2, "offline": 0 }
  }
}
```

- `status = "ok"` khi API + database up; monitoring/server connection lỗi → `"degraded"` (HTTP 200), database down → `"error"` (HTTP 503).
- Endpoint này là ngoại lệ của format `{ success, data }` để tương thích với load balancer / uptime checker.
- `scripts/health-check.sh` gọi `HEALTH_CHECK_URL`, exit 0 chỉ khi `status=ok`.

---

## 10. Cài đặt lần đầu (tóm tắt)

1. `apt install nginx postgresql git`; Node.js LTS (NodeSource hoặc `nvm` theo `.nvmrc`); `npm i -g pm2`.
2. Tạo user `sms`, `git clone` vào `/opt/server-management`.
3. Chạy `create-app-role.sql`; tạo `.env` từ `.env.example`.
4. `scripts/deploy.sh` (lần đầu kèm `npm run db:seed -w apps/api` để tạo role/permission/super admin).
5. Copy template Nginx → `/etc/nginx/sites-available/`, `nginx -t`, reload; cấp chứng chỉ TLS.
6. `ufw allow 22,80,443/tcp && ufw enable`.
7. `pm2 save && pm2 startup ...`; cài `pm2-logrotate`; cron backup.

---

## 11. Đưa một server vào quản lý (SSH)

Các lệnh dưới đây do **quản trị viên chạy trên server đích** (cần sudo trên máy đó). Backend không bao giờ tự chạy lệnh root.

1. **Tạo tài khoản giám sát không đặc quyền** — chỉ đọc `/proc`, `df`, `ps`, `who`; không nằm trong `sudo`/`docker`:

   ```bash
   sudo adduser --system --group --shell /bin/sh --home /var/lib/sms-agent sms-agent
   sudo install -d -m 700 -o sms-agent -g sms-agent /var/lib/sms-agent/.ssh
   ```

   Shell `/bin/sh` và không có `.bashrc`: sshd chạy mọi lệnh qua shell của user, `.bashrc` nặng (conda, nvm…) làm mỗi lệnh chậm ~1 s — monitoring chạy mỗi 5 s sẽ không theo kịp.

2. **Thêm server trên web** (`Servers → Thêm server`): kiểu SSH, user `sms-agent`, port SSH. Nên nhập fingerprint host key lấy trực tiếp trên server:

   ```bash
   ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub   # → SHA256:...
   ```

3. **Sinh SSH key** ở trang chi tiết server → copy public key → cài lên server:

   ```bash
   echo 'ssh-ed25519 AAAA... server-management' | sudo tee -a /var/lib/sms-agent/.ssh/authorized_keys
   sudo chown sms-agent:sms-agent /var/lib/sms-agent/.ssh/authorized_keys
   sudo chmod 600 /var/lib/sms-agent/.ssh/authorized_keys
   ```

   Có thể siết thêm trong `authorized_keys`: `from="<IP backend>",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty ssh-ed25519 AAAA...`.

4. Bấm **Kiểm tra kết nối** → trạng thái `Online`, thông tin OS/CPU/RAM được điền. Nếu đã bỏ trống fingerprint ở bước 2, đối chiếu fingerprint vừa được ghi nhận với kết quả `ssh-keygen` ở trên.

5. Firewall server đích: chỉ cho IP của backend vào cổng SSH nếu có thể (`ufw allow from <IP backend> to any port 22`).

Thu hồi: xoá dòng tương ứng trong `authorized_keys` và bấm **Ngừng sử dụng** (xoá key khỏi DB, tắt giám sát, giữ lịch sử).
