/* 在网上找歌词。用的是 LRCLIB，公开的歌词库，不用注册。只发出歌名和歌手，歌不发 */
const LRCLIB = 'https://lrclib.net/api/search?q=';
/* 从文件名里看出歌名和歌手。下载来的多半是“歌手 - 歌名”，前后常带着序号、音质、网站名 */
function songName(file) {
  const s = file
      .replace(/\.[^.]+$/, '')
      .replace(/_+/g, ' ')
      .replace(/[[【(（][^\]】)）]*(mqms|official|lyrics?|audio|video|\bmv\b|\bh[dq]\b|\bsq\b|kbps|www\.|\.com|无损|高清|高音质|歌词|官方)[^\]】)）]*[\]】)）]/gi, ' ')
      .replace(/(^|\s|-)(\d{3}k(bps)?|flac|mp3|hi-?res|mqms\d?|无损)(?=\s|$)/gi, ' ')
      .replace(/^\s*\d{1,3}\s*[.、\-\s]\s*(?=\S*[^\d\s])/, (m, at, all) => (/[.、\-]/.test(m) || isC(all) ? '' : m))
      .replace(/\s+/g, ' ')
      .trim(),
    p = s.split(/\s+[-–—]\s+/),
    q = p.length < 2 && isC(s) ? s.split(/\s*[-–—]\s*/).filter(Boolean) : p;
  return q.length > 1 ? { ttl: q.slice(1).join(' - '), sub: q[0] } : { ttl: s, sub: '' };
}
/* 录音、随手导出的文件，名字里没有歌名，不用拿去找 */
const noName = t => !/[\p{L}]/u.test(t) || /^(新?录音|录屏|未命名|音频|视频|伴奏|recording|record|audio|video|track|untitled|voice|mmexport|img|vid|wx|screen)[\s\d_\-()（）]*$/i.test(t);
/* 找到的是不是手上这首。歌名、歌手在文件名里谁前谁后说不准，两种都看 */
function sameSong(x, ttl, sub) {
  const [n, by, a, b] = [x.n, x.by, ttl, sub].map(keyOf),
    in_ = (p, q) => !!p && !!q && (p.includes(q) || q.includes(p));
  return x.off <= 3 && ((in_(n, a) && (!b || in_(by, b) || x.off <= 1.5)) || (in_(n, b) && in_(by, a)));
}
/* 库里的歌名常把歌手也写进去，拿掉 */
const bareName = x =>
  (x.by ? x.n.replace(x.by, ' ') : x.n).replace(/^[\s\d.\-–—_]+(?=\S)|[\s\-–—_]+$/g, '').trim() || x.n;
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
