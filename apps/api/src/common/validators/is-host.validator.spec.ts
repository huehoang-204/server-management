import { isHost } from './is-host.validator';

describe('isHost', () => {
  it.each(['aiot-01', 'server.lab.local', '10.0.0.5', '::1', 'fe80::1'])(
    'chấp nhận %s',
    (value) => {
      expect(isHost(value)).toBe(true);
    },
  );

  it.each(['', '-bad', 'bad-', 'a b', 'host;rm -rf', 'x'.repeat(254), '$(id)', 'a..b'])(
    'từ chối "%s"',
    (value) => {
      expect(isHost(value)).toBe(false);
    },
  );
});
