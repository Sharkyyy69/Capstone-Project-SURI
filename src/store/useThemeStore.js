import { create } from 'zustand';

const STORAGE_KEY = 'suri-theme';

function getStored() {
  try { return localStorage.getItem(STORAGE_KEY) || 'light'; } catch { return 'light'; }
}

function apply(mode) {
  const html = document.documentElement;
  if (mode === 'dark') {
    html.classList.add('dark');
  } else {
    html.classList.remove('dark');
  }
}

// Apply immediately on load (before React renders)
apply(getStored());

const useThemeStore = create((set) => ({
  mode: getStored(),
  toggle: () => set((state) => {
    const next = state.mode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(STORAGE_KEY, next); } catch (_e) { /* storage unavailable */ }
    apply(next);
    return { mode: next };
  }),
}));

export default useThemeStore;
