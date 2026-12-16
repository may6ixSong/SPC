import { create } from 'zustand';

export type ToastTone = 'ok' | 'error' | 'info';
interface ToastState { msg: string | null; tone: ToastTone; seq: number; show: (msg: string, tone?: ToastTone) => void; hide: () => void }

export const useToastStore = create<ToastState>((set) => ({
  msg: null, tone: 'info', seq: 0,
  show: (msg, tone = 'info') => set((s) => ({ msg, tone, seq: s.seq + 1 })),
  hide: () => set({ msg: null }),
}));

export const toast = (msg: string, tone: ToastTone = 'info') => useToastStore.getState().show(msg, tone);
