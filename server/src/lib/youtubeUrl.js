/** Normalize stored YouTube / Shorts URL (length cap only). */
export function normalizeYoutubeUrl(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  return s.length > 500 ? s.slice(0, 500) : s;
}
