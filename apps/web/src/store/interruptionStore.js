import { create } from 'zustand';

export const useInterruptionStore = create((set, get) => ({
  activeInterruption: null,
  recentObjectIds: [],
  recentModeIds: [],
  widgetOpen: false,
  realtimeBanner: null,

  openInterruption(payload) {
    const prevObjects = get().recentObjectIds;
    const nextObjects = [
      ...prevObjects,
      ...(payload.objects || []).map((o) => o.id)
    ].slice(-8);

    const nextModes = [...get().recentModeIds, payload.effectiveMode].slice(-6);

    set({
      activeInterruption: payload,
      recentObjectIds: nextObjects,
      recentModeIds: nextModes
    });
  },

  closeInterruption() {
    set({ activeInterruption: null });
  },

  setWidgetOpen(open) {
    set({ widgetOpen: Boolean(open) });
  },

  toggleWidget() {
    set((s) => ({ widgetOpen: !s.widgetOpen }));
  },

  setRealtimeBanner(banner) {
    set({ realtimeBanner: banner });
  }
}));
