/** Extract 11-char YouTube video id from common URL shapes (watch, shorts, youtu.be, embed). */
export function parseYoutubeVideoId(url) {
  if (!url || typeof url !== 'string') return null;
  const u = url.trim();
  if (!u) return null;

  const shorts = u.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})(?:\?|\/|$)/);
  if (shorts) return shorts[1];

  const watch = u.match(/[?&]v=([a-zA-Z0-9_-]{11})(?:&|#|$)/);
  if (watch) return watch[1];

  const be = u.match(/youtu\.be\/([a-zA-Z0-9_-]{11})(?:\?|#|$)/);
  if (be) return be[1];

  const embed = u.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})(?:\?|$)/);
  if (embed) return embed[1];

  return null;
}

export function youtubeEmbedSrc(videoId, { autoplay = false } = {}) {
  if (!videoId) return null;
  const q = autoplay ? '?autoplay=1&rel=0' : '?rel=0';
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}${q}`;
}
