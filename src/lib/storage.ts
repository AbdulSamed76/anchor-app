// Native: SQLite-backed key-value store (on-device only).
import Storage from 'expo-sqlite/kv-store';

export const kv = {
  get: (k: string) => Storage.getItem(k),
  set: (k: string, v: string) => Storage.setItem(k, v),
  remove: (k: string) => Storage.removeItem(k),
  /** Synchronous versions, for the moment just before the app may close (a crash). */
  getSync: (k: string) => Storage.getItemSync(k),
  setSync: (k: string, v: string) => { Storage.setItemSync(k, v); },
  removeSync: (k: string) => { Storage.removeItemSync(k); },
};
