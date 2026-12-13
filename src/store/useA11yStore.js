/**
 * useA11yStore — manages accessibility preferences:
 *   - colorBlind: applies a deuteranopia-safe CSS filter to the whole page
 */
import { create } from 'zustand';

const STORAGE_KEY = 'suri-a11y';

function getStored() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
}

function applyColorBlind(enabled) {
  const html = document.documentElement;
  if (enabled) {
    html.classList.add('color-blind');
  } else {
    html.classList.remove('color-blind');
  }
}

// Apply immediately on load
const stored = getStored();
applyColorBlind(!!stored.colorBlind);

const useA11yStore = create((set) => ({
  colorBlind: !!stored.colorBlind,
  toggleColorBlind: () => set((state) => {
    const next = !state.colorBlind;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ colorBlind: next })); } catch (_e) { /* storage unavailable */ }
    applyColorBlind(next);
    return { colorBlind: next };
  }),
}));

export default useA11yStore;
