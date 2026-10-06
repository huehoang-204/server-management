/** Số liệu server + trạng thái — cho người có SERVER_MONITOR và được xem server đó. */
export function serverRoom(serverId: string): string {
  return `server:${serverId}`;
}

/** Danh sách user đang dùng server (thông tin cá nhân) — thêm điều kiện USER_VIEW. */
export function serverUsersRoom(serverId: string): string {
  return `server:${serverId}:users`;
}
