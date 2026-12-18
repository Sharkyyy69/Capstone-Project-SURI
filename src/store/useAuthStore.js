import { create } from 'zustand';

const LS_KEY = 'suri-auth';       // persisted (stay signed in)
const SS_KEY = 'suri-auth-session'; // session-only (not persisted)

function getStoredAuth() {
  if (typeof window === 'undefined') return { user: null, token: null };
  try {
    const stored =
      window.localStorage.getItem(LS_KEY) ||
      window.sessionStorage.getItem(SS_KEY);
    if (!stored) return { user: null, token: null };
    const parsed = JSON.parse(stored);
    return { user: parsed?.user ?? null, token: parsed?.token ?? null };
  } catch {
    return { user: null, token: null };
  }
}

const useAuthStore = create((set) => ({
  user: getStoredAuth().user,
  token: getStoredAuth().token,
  setAuth: (user, token, persist = true) => {
    if (typeof window !== 'undefined') {
      const payload = JSON.stringify({ user, token });
      if (persist) {
        window.localStorage.setItem(LS_KEY, payload);
        window.sessionStorage.removeItem(SS_KEY);
      } else {
        window.sessionStorage.setItem(SS_KEY, payload);
        window.localStorage.removeItem(LS_KEY);
      }
    }
    set({ user, token });
  },
  updateUser: (user) => {
    if (typeof window !== 'undefined') {
      for (const [storage, key] of [
        [window.localStorage, LS_KEY],
        [window.sessionStorage, SS_KEY],
      ]) {
        const stored = storage.getItem(key);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            storage.setItem(key, JSON.stringify({ ...parsed, user }));
          } catch {
            // Leave malformed storage alone.
          }
        }
      }
    }
    set({ user });
  },
  clearAuth: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(LS_KEY);
      window.sessionStorage.removeItem(SS_KEY);
    }
    set({ user: null, token: null });
  },
}));

export default useAuthStore;
