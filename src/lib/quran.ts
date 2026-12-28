// Full Qur'an: Uthmani Arabic (quran-json, CC BY 4.0) + Pickthall's English translation (1930, public domain).
// Each surah: { n, ar, tr, en, v: [arabic, english][] }
import data from '../data/quran.json';

export type Surah = { n: number; ar: string; tr: string; en: string; v: [string, string][] };
export const QURAN = data as unknown as Surah[];

export function parseRef(ref: string) {
  const [s, v] = ref.split(':').map(Number);
  return { s, v };
}
export function getAyah(ref: string) {
  const { s, v } = parseRef(ref);
  const su = QURAN[s - 1];
  const a = su.v[v - 1];
  return { s, v, ar: a[0], en: a[1], surah: su };
}
