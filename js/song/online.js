/* 在网上找歌词。用的是 LRCLIB，公开的歌词库，不用注册。只在人点了“搜索”以后才联网，只发出搜索框里的几个字 */
const LRCLIB = 'https://lrclib.net/api/search?q=';
/* 同一首歌常有好几个版本，长短和手上这首越接近的越靠前，长短差不多时带时间的靠前 */
function rankLyrics(A, len) {
  const S_ = v => (typeof v === 'string' ? v.trim() : ''),
    num = v => (typeof v === 'number' && isFinite(v) ? v : null);
  return (
    (Array.isArray(A) ? A : [])
      .filter(x => x && !x.instrumental && (S_(x.syncedLyrics) || S_(x.plainLyrics)))
      .map(x => {
        const d = num(x.duration),
          off = d == null ? 999 : Math.abs(d - len),
          timed = S_(x.syncedLyrics),
          /* 长短对得上，里面的时间才能用；对不上的只取文字，交给自动识别 */
          fits = !!timed && off <= 3;
        return {
          n: S_(x.trackName).slice(0, 120),
          by: S_(x.artistName).slice(0, 120),
          len: d,
          fits,
          off,
          text: fits ? timed : S_(x.plainLyrics) || timed.replace(/^(\[[\d:.]+\]\s*)+/gm, '')
        };
      })
      .sort((a, b) => Math.round(a.off / 3) - Math.round(b.off / 3) || b.fits - a.fits)
      /* 库里常有好几份一样的，只留一份 */
      .filter((x, i, L) => L.findIndex(y => y.text === x.text) === i)
      .slice(0, 12)
  );
}
async function findLyrics(q, len) {
  const c = new AbortController(),
    z = setTimeout(() => c.abort(), 15000);
  try {
    const r = await fetch(LRCLIB + encodeURIComponent(q), { signal: c.signal });
    if (!r.ok) throw Error(r.status);
    return rankLyrics(await r.json(), len);
  } finally {
    clearTimeout(z);
  }
}
