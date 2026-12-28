// Web (used only for testing in a browser): localStorage.
export const kv = {
  get: async (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: async (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} },
  remove: async (k: string) => { try { localStorage.removeItem(k); } catch {} },
};
