export interface InterfaceCounters {
  name: string;
  rxBytes: number;
  txBytes: number;
}

/** Interface ảo (loopback, docker, bridge, VPN) — bỏ để không đếm trùng lưu lượng. */
const VIRTUAL_INTERFACE = /^(lo|veth|docker|br-|virbr|vnet|tun|tap|cni|flannel|cali)/;

export function isPhysicalInterface(name: string): boolean {
  return !VIRTUAL_INTERFACE.test(name);
}

/** /proc/net/dev: "  eno1: rxBytes rxPackets ... (8 cột rx) txBytes ..." */
export function parseNetDev(content: string): InterfaceCounters[] {
  const counters: InterfaceCounters[] = [];
  for (const line of content.split('\n')) {
    const separator = line.indexOf(':');
    if (separator <= 0 || line.includes('|')) continue;
    const name = line.slice(0, separator).trim();
    const fields = line
      .slice(separator + 1)
      .trim()
      .split(/\s+/)
      .map(Number);
    const rxBytes = fields[0];
    const txBytes = fields[8];
    if (
      rxBytes === undefined ||
      txBytes === undefined ||
      !Number.isFinite(rxBytes) ||
      !Number.isFinite(txBytes)
    ) {
      continue;
    }
    counters.push({ name, rxBytes, txBytes });
  }
  return counters;
}
