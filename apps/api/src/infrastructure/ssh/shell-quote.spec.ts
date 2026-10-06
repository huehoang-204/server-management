import { execFileSync } from 'node:child_process';

import { joinShellCommand, quoteShellArgument } from './shell-quote';

/** Cho /bin/sh thật phân tích chuỗi đã quote rồi in lại từng argv → phải khớp đầu vào. */
function roundTrip(argv: string[]): string[] {
  const command = `printf '%s\\0' ${joinShellCommand(argv)}`;
  const output = execFileSync('/bin/sh', ['-c', command], { encoding: 'utf8' });
  return output.split('\0').slice(0, -1);
}

describe('shell-quote', () => {
  it('giữ nguyên đối số an toàn', () => {
    expect(quoteShellArgument('/proc/meminfo')).toBe('/proc/meminfo');
  });

  it('đối số rỗng → hai nháy đơn', () => {
    expect(quoteShellArgument('')).toBe("''");
  });

  it.each([
    ['dấu chấm phẩy', '; rm -rf /'],
    ['command substitution', '$(id)'],
    ['backtick', '`id`'],
    ['nháy đơn', "it's"],
    ['xuống dòng', 'a\nb'],
    ['glob + biến', '* $HOME'],
    ['pipe/redirect', 'a | b > /tmp/x'],
  ])('shell hiểu %s như dữ liệu, không thực thi', (_label, argument) => {
    expect(roundTrip(['echo', argument])).toEqual(['echo', argument]);
  });

  it('từ chối ký tự NUL', () => {
    expect(() => quoteShellArgument('a\0b')).toThrow();
  });
});
