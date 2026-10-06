import { create } from 'zustand';

export type RealtimeConnectionState = 'idle' | 'connecting' | 'connected' | 'disconnected';

interface RealtimeState {
  connectionState: RealtimeConnectionState;
  setConnectionState: (state: RealtimeConnectionState) => void;
}

export const useRealtimeStore = create<RealtimeState>()((set) => ({
  connectionState: 'idle',
  setConnectionState: (connectionState) => set({ connectionState }),
}));
