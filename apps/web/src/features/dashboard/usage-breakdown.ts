import { type ActiveUser, type ServerMetricSnapshot } from '@sms/shared-types';

import { formatBytes } from '@/utils/format-bytes';

/** Số người được tô màu riêng; còn lại gộp vào "Khác" (donut chỉ dễ đọc khi ≤ 6 phần). */
export const MAX_HIGHLIGHTED_USERS = 4;
export const USER_SLOT_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
] as const;

export type ResourceKind = 'cpu' | 'memory' | 'gpuMemory';

export interface UsageSegment {
  key: string;
  label: string;
  /** % trên tổng năng lực của tài nguyên. */
  percent: number;
  /** Giá trị tuyệt đối dạng chữ cho tooltip/legend (vd: "8.4 GB", "≈ 5.0 cores"). */
  detail: string;
  color: string;
  kind: 'user' | 'others' | 'free';
}

export interface ResourceBreakdown {
  resource: ResourceKind;
  title: string;
  usedPercent: number;
  capacityLabel: string;
  segments: UsageSegment[];
}

/** username → slot màu (0..3). Giữ ổn định giữa các lần cập nhật realtime. */
export type ColorAssignment = Readonly<Record<string, number>>;

interface ResourceAccessor {
  title: string;
  /** % đã dùng của toàn server. */
  used: (snapshot: ServerMetricSnapshot) => number;
  /** % của một user. */
  share: (user: ActiveUser, snapshot: ServerMetricSnapshot) => number;
  /** Đổi % sang giá trị tuyệt đối dễ hiểu. */
  detail: (percent: number, snapshot: ServerMetricSnapshot) => string;
  capacity: (snapshot: ServerMetricSnapshot) => string;
}

const firstGpu = (snapshot: ServerMetricSnapshot) => snapshot.gpus[0];

const RESOURCES: Record<ResourceKind, ResourceAccessor> = {
  cpu: {
    title: 'CPU',
    used: (snapshot) => snapshot.cpu.usagePercent,
    share: (user) => user.cpuPercent,
    detail: (percent, snapshot) => `≈ ${((percent / 100) * snapshot.cpu.cores).toFixed(1)} cores`,
    capacity: (snapshot) => `${snapshot.cpu.cores} cores`,
  },
  memory: {
    title: 'RAM',
    used: (snapshot) => snapshot.memory.usagePercent,
    share: (user, snapshot) => (user.memoryRssBytes / snapshot.memory.totalBytes) * 100,
    detail: (percent, snapshot) => formatBytes((percent / 100) * snapshot.memory.totalBytes),
    capacity: (snapshot) => formatBytes(snapshot.memory.totalBytes),
  },
  gpuMemory: {
    title: 'VRAM GPU',
    used: (snapshot) => firstGpu(snapshot)?.memoryUsagePercent ?? 0,
    share: (user, snapshot) => {
      const total = firstGpu(snapshot)?.memoryTotalBytes ?? 0;
      return total > 0 ? (user.gpuMemoryBytes / total) * 100 : 0;
    },
    detail: (percent, snapshot) =>
      formatBytes((percent / 100) * (firstGpu(snapshot)?.memoryTotalBytes ?? 0)),
    capacity: (snapshot) => formatBytes(firstGpu(snapshot)?.memoryTotalBytes ?? 0),
  },
};

/**
 * Chọn những người nổi bật nhất: xếp theo phần lớn nhất họ chiếm trên bất kỳ tài nguyên nào,
 * nên người chiếm nhiều GPU nhưng ít CPU vẫn được tô màu riêng.
 */
export function selectHighlightedUsers(
  users: ActiveUser[],
  snapshot: ServerMetricSnapshot,
): string[] {
  const resources: ResourceKind[] =
    snapshot.gpus.length > 0 ? ['cpu', 'memory', 'gpuMemory'] : ['cpu', 'memory'];
  return users
    .map((user) => ({
      username: user.linuxUsername,
      score: Math.max(...resources.map((resource) => RESOURCES[resource].share(user, snapshot))),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_HIGHLIGHTED_USERS)
    .map((entry) => entry.username);
}

/**
 * Màu đi theo người, không theo thứ hạng: người đã có màu giữ nguyên màu; người mới nhận
 * slot còn trống. Trả về chính `previous` nếu không đổi (để so sánh tham chiếu).
 */
export function assignColorSlots(
  previous: ColorAssignment,
  highlighted: string[],
): ColorAssignment {
  const next: Record<string, number> = {};
  for (const username of highlighted) {
    const slot = previous[username];
    if (slot !== undefined) next[username] = slot;
  }
  const usedSlots = new Set(Object.values(next));
  for (const username of highlighted) {
    if (next[username] !== undefined) continue;
    const freeSlot = USER_SLOT_COLORS.findIndex((_color, index) => !usedSlots.has(index));
    next[username] = freeSlot;
    usedSlots.add(freeSlot);
  }
  const unchanged =
    Object.keys(next).length === Object.keys(previous).length &&
    Object.entries(next).every(([username, slot]) => previous[username] === slot);
  return unchanged ? previous : next;
}

/**
 * Chia phần "đã dùng" của một tài nguyên theo người dùng nổi bật; phần còn lại của "đã dùng"
 * (user khác, root, kernel, cache…) gộp vào "Khác". RSS có thể đếm trùng bộ nhớ chia sẻ →
 * nếu tổng các user vượt mức đã dùng thì vòng lấy theo tổng user.
 */
export function buildResourceBreakdown(
  resource: ResourceKind,
  snapshot: ServerMetricSnapshot,
  users: ActiveUser[],
  assignment: ColorAssignment,
): ResourceBreakdown {
  const accessor = RESOURCES[resource];
  const usedPercent = accessor.used(snapshot);
  const userSegments: UsageSegment[] = users
    .filter((user) => assignment[user.linuxUsername] !== undefined)
    .map((user) => {
      const percent = accessor.share(user, snapshot);
      const slot = assignment[user.linuxUsername] ?? 0;
      return {
        key: user.linuxUsername,
        label: /^\d+$/.test(user.linuxUsername) ? `UID ${user.linuxUsername}` : user.linuxUsername,
        percent,
        detail: accessor.detail(percent, snapshot),
        color: USER_SLOT_COLORS[slot] ?? USER_SLOT_COLORS[0],
        kind: 'user' as const,
      };
    })
    .filter((segment) => segment.percent > 0)
    .sort((a, b) => b.percent - a.percent);

  const highlightedTotal = userSegments.reduce((sum, segment) => sum + segment.percent, 0);
  const othersPercent = Math.max(0, usedPercent - highlightedTotal);
  const freePercent = Math.max(0, 100 - Math.max(usedPercent, highlightedTotal));
  const segments: UsageSegment[] = [
    ...userSegments,
    {
      key: '__others',
      label: 'Khác',
      percent: othersPercent,
      detail: `${accessor.detail(othersPercent, snapshot)} · user khác, hệ thống, bộ đệm`,
      color: 'var(--chart-axis)',
      kind: 'others',
    },
    {
      key: '__free',
      label: 'Còn trống',
      percent: freePercent,
      detail: accessor.detail(freePercent, snapshot),
      color: 'var(--chart-grid)',
      kind: 'free',
    },
  ];
  return {
    resource,
    title: accessor.title,
    usedPercent,
    capacityLabel: accessor.capacity(snapshot),
    segments: segments.filter((segment) => segment.percent > 0),
  };
}
