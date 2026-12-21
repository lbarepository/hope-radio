import { create } from 'zustand';

interface TrackMeta {
  title: string;
  artist: string;
  coverUrl: string;
}

interface PlayerState {
  isVisible: boolean;
  isPlaying: boolean;
  volume: number;
  meta: TrackMeta | null;
  streamUrl: string | null;
  /** true pour un fichier audio fini (podcast), false pour un flux en direct. */
  isFile: boolean;
  currentTime: number;
  show: () => void;
  hide: () => void;
  toggle: () => void;
  setPlaying: (playing: boolean) => void;
  setVolume: (volume: number) => void;
  setMeta: (meta: TrackMeta) => void;
  setCurrentTime: (seconds: number) => void;
  playStream: (url: string | null, options?: { isFile?: boolean }) => void;
  stopStream: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  isVisible: false,
  isPlaying: false,
  volume: 1,
  meta: null,
  streamUrl: null,
  isFile: false,
  currentTime: 0,
  show: () => set({ isVisible: true, isPlaying: true }),
  hide: () => set({ isVisible: false, isPlaying: false }),
  toggle: () => get().isVisible
    ? set({ isVisible: false, isPlaying: false })
    : set({ isVisible: true, isPlaying: true }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  setVolume: (volume) => set({ volume }),
  setMeta: (meta) => set({ meta }),
  setCurrentTime: (currentTime) => set({ currentTime }),
  playStream: (url, options) => set({ streamUrl: url, isFile: options?.isFile ?? false, isVisible: true, isPlaying: true, currentTime: 0 }),
  stopStream: () => set({ isVisible: false, isPlaying: false, streamUrl: null, isFile: false, currentTime: 0 }),
}));
