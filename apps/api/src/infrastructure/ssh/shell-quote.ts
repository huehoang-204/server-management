const SAFE_ARGUMENT = /^[A-Za-z0-9_/.,:=@%+-]+$/;

/**
 * SSH exec nhận MỘT chuỗi lệnh (shell phía server phân tích) → mỗi argv phải được quote.
 * Dùng nháy đơn POSIX: bên trong không có ký tự nào được diễn giải, trừ chính dấu nháy đơn.
 */
export function quoteShellArgument(argument: string): string {
  if (argument.includes('\0')) throw new Error('Đối số chứa ký tự NUL');
  if (argument.length === 0) return "''";
  if (SAFE_ARGUMENT.test(argument)) return argument;
  return `'${argument.replace(/'/g, `'\\''`)}'`;
}

export function joinShellCommand(argv: readonly string[]): string {
  return argv.map(quoteShellArgument).join(' ');
}
