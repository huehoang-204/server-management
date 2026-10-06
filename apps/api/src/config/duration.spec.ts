import { parseDurationToSeconds } from './duration';

describe('parseDurationToSeconds', () => {
  it.each([
    ['30s', 30],
    ['15m', 900],
    ['12h', 43_200],
    ['7d', 604_800],
  ])('%s → %d giây', (input, expected) => {
    expect(parseDurationToSeconds(input)).toBe(expected);
  });

  it.each(['', '15', 'm', '1w', '-5m', '1.5h', '0m'])('từ chối "%s"', (input) => {
    expect(() => parseDurationToSeconds(input)).toThrow();
  });
});
