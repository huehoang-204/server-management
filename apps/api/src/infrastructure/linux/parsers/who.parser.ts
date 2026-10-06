export interface LoginSession {
  user: string;
  tty: string;
  /** Giờ đăng nhập theo giờ địa phương của server: "YYYY-MM-DD HH:MM" (đã suy ra năm nếu thiếu). */
  localLoginTime: string;
  remoteHost: string | null;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Locale thường: "2026-10-02 15:31". Locale C/POSIX: "Oct  2 15:31" (không có năm).
const ISO_LINE = /^(\S+)\s+(\S+)\s+(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})(?:\s+\((.*)\))?\s*$/;
const POSIX_LINE = /^(\S+)\s+(\S+)\s+([A-Z][a-z]{2})\s+(\d{1,2}) (\d{2}:\d{2})(?:\s+\((.*)\))?\s*$/;

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Dạng không có năm: lấy năm hiện tại của server; nếu ra ngày ở tương lai (đăng nhập từ
 * tháng 12, nay là tháng 1) thì lùi một năm.
 */
function inferDate(
  monthName: string,
  day: number,
  serverNow: { year: number; month: number; day: number },
): string | null {
  const month = MONTHS.indexOf(monthName) + 1;
  if (month === 0) return null;
  const isFuture = month > serverNow.month || (month === serverNow.month && day > serverNow.day);
  return `${isFuture ? serverNow.year - 1 : serverNow.year}-${pad(month)}-${pad(day)}`;
}

/**
 * `who --ips`. Host trong ngoặc: IP khi SSH, "tmux(…)" / ":0" khi phiên cục bộ.
 * `serverNow` = ngày hiện tại theo giờ địa phương của server (để suy năm).
 */
export function parseWho(
  content: string,
  serverNow: { year: number; month: number; day: number },
): LoginSession[] {
  const sessions: LoginSession[] = [];
  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    const iso = ISO_LINE.exec(line);
    if (iso?.[1] && iso[2] && iso[3] && iso[4]) {
      sessions.push({
        user: iso[1],
        tty: iso[2],
        localLoginTime: `${iso[3]} ${iso[4]}`,
        remoteHost: iso[5]?.trim() || null,
      });
      continue;
    }
    const posix = POSIX_LINE.exec(line);
    if (!posix?.[1] || !posix[2] || !posix[3] || !posix[4] || !posix[5]) continue;
    const date = inferDate(posix[3], Number(posix[4]), serverNow);
    if (!date) continue;
    sessions.push({
      user: posix[1],
      tty: posix[2],
      localLoginTime: `${date} ${posix[5]}`,
      remoteHost: posix[6]?.trim() || null,
    });
  }
  return sessions;
}
