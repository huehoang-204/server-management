-- =============================================================================
-- Tạo database + 2 role cho Server Management System. Chạy MỘT lần.
--   owner : chạy migration (prisma migrate deploy)
--   app   : runtime của API, chỉ DML
-- Không role nào là superuser. Password truyền qua biến psql, không ghi trong file:
--   psql -v owner_password='...' -v app_password='...' -f create-app-role.sql
-- =============================================================================
\set ON_ERROR_STOP on

CREATE ROLE server_management_owner LOGIN PASSWORD :'owner_password';
CREATE ROLE server_management_app   LOGIN PASSWORD :'app_password';
CREATE DATABASE server_management OWNER server_management_owner;

-- Prisma gửi DateTime dạng UTC không kèm offset → DB phải chạy ở UTC để lưu đúng thời điểm.
ALTER DATABASE server_management SET timezone TO 'UTC';

\connect server_management

REVOKE ALL ON DATABASE server_management FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE server_management TO server_management_app;

CREATE SCHEMA app AUTHORIZATION server_management_owner;
GRANT USAGE ON SCHEMA app TO server_management_app;

ALTER DEFAULT PRIVILEGES FOR ROLE server_management_owner IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO server_management_app;
ALTER DEFAULT PRIVILEGES FOR ROLE server_management_owner IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO server_management_app;
