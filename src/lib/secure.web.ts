// Web testing fallback. Real phones use expo-secure-store (see secure.ts).
import { kv } from './storage';
export const secure = { get: (k: string) => kv.get('secure.' + k), set: (k: string, v: string) => kv.set('secure.' + k, v), remove: (k: string) => kv.remove('secure.' + k) };
