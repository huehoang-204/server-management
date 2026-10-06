import {
  type InterfaceCounters,
  isPhysicalInterface,
} from '../../../infrastructure/linux/parsers/net-dev.parser';

export interface NetworkTotals {
  rxBytes: number;
  txBytes: number;
}

export function sumPhysicalInterfaces(interfaces: InterfaceCounters[]): NetworkTotals {
  return interfaces
    .filter((iface) => isPhysicalInterface(iface.name))
    .reduce(
      (totals, iface) => ({
        rxBytes: totals.rxBytes + iface.rxBytes,
        txBytes: totals.txBytes + iface.txBytes,
      }),
      {
        rxBytes: 0,
        txBytes: 0,
      },
    );
}

/** byte/giây; counter giảm (interface reset/đổi) → 0 thay vì số âm. */
export function computeNetworkRate(
  previous: NetworkTotals | undefined,
  current: NetworkTotals,
  elapsedSeconds: number,
): { rxBytesPerSec: number; txBytesPerSec: number } {
  if (!previous || elapsedSeconds <= 0) return { rxBytesPerSec: 0, txBytesPerSec: 0 };
  const rate = (now: number, before: number) => Math.max(0, now - before) / elapsedSeconds;
  return {
    rxBytesPerSec: Math.round(rate(current.rxBytes, previous.rxBytes)),
    txBytesPerSec: Math.round(rate(current.txBytes, previous.txBytes)),
  };
}
