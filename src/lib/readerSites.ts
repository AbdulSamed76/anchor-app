// The in-app book reader may only show these sites (and their subdomains), so it can never be used
// as a general browser to get around Anchor's protection.
export const READER_SITES = [
  'dar-us-salam.com',
  'hoopladigital.com',
  'openlibrary.org', 'archive.org',
  'overdrive.com', 'libbyapp.com',
  'muslimcentral.com',
  'islamhouse.com', 'd1.islamhouse.com',
  'islamicbookstore.com',
  'abebooks.co.uk', 'abebooks.com',
  'docs.google.com', // shows PDFs, which Android's web view cannot open by itself
];

export function hostOf(url: string) {
  const m = /^https?:\/\/([^/?#]+)/i.exec(url);
  return m ? m[1].toLowerCase().replace(/^www\./, '') : '';
}

export function allowedInReader(url: string) {
  if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) return true;
  const h = hostOf(url);
  return !!h && READER_SITES.some(d => h === d || h.endsWith('.' + d));
}

/** PDFs open through Google's viewer, because the Android web view cannot display them. */
export function readerUrl(url: string) {
  return /\.pdf($|\?)/i.test(url) ? `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(url)}` : url;
}
