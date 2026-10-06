import { create } from 'zustand';

interface SelectedServerState {
  /** null = chưa chọn → dashboard tự chọn server đầu tiên. */
  serverId: string | null;
  selectServer: (serverId: string) => void;
}

export const useSelectedServerStore = create<SelectedServerState>()((set) => ({
  serverId: null,
  selectServer: (serverId) => set({ serverId }),
}));
