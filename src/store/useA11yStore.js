/**
 * useA11yStore — accessibility preferences, saved in this browser.
 *   - largeText: makes all text and controls about 20% larger
 *
 * The old colour-blind filter was removed: it hue-shifted the whole screen,
 * including product photos. Results now carry a shape and a word, so they
 * read the same with any colour vision.
 */
import { create } from 'zustand';

const STORAGE_KEY = 'suri-a11y';

function getStored() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
}

function applyLargeText(enabled) {
  document.documentElement.classList.toggle('text-large', enabled);
}

// Apply immediately on load, before React renders.
const stored = getStored();
applyLargeText(!!stored.largeText);

const useA11yStore = create((set) => ({
  largeText: !!stored.largeText,
  toggleLargeText: () => set((state) => {
    const next = !state.largeText;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ largeText: next })); } catch (_e) { /* storage unavailable */ }
    applyLargeText(next);
    return { largeText: next };
  }),
}));

export default useA11yStore;
