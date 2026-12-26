/* 自己的照片和视频当背景：每段一张，铺满裁切，慢慢推近。文件存在浏览器里，不上传 */
const MEDIA = {};
const isVideo = f => /^video\//.test(f.type) || /\.(mp4|webm|mov|m4v)$/i.test(f.name),
  newId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
async function addMedia(id, file) {
  if (isVideo(file)) {
    const v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true;
    v.preload = 'auto';
    v.src = URL.createObjectURL(file);
    await new Promise((ok, no) => {
      v.onloadeddata = ok;
      v.onerror = () => no(Error('video'));
      setTimeout(() => no(Error('video')), 15000);
    });
    if (!v.videoWidth) throw Error('video');
    v.onseeked = () => {
      if (!playing && !busy) paint();
    };
    MEDIA[id] = { id, v, w: v.videoWidth, h: v.videoHeight, name: file.name, file };
  } else {
    let b = await createImageBitmap(file);
    const k = Math.min(1, 2600 / Math.max(b.width, b.height));
    if (k < 1) {
      const s = await createImageBitmap(b, {
        resizeWidth: Math.round(b.width * k),
        resizeHeight: Math.round(b.height * k),
        resizeQuality: 'high'
      });
      b.close();
      b = s;
    }
    MEDIA[id] = { id, b, w: b.width, h: b.height, name: file.name };
  }
  return MEDIA[id];
}
/* 放掉一张照片或一段视频占的内存 */
function dropMedia(id) {
  const m = MEDIA[id];
  if (!m) return;
  delete MEDIA[id];
  closeReel(m);
  if (m.b) m.b.close();
  if (m.v) {
    m.v.onseeked = null;
    m.v.pause();
    URL.revokeObjectURL(m.v.src);
    m.v.removeAttribute('src');
    m.v.load();
  }
}
/* 清掉哪里都用不到的。能撤销回去的还算在用，所以撤销不会丢照片。示例不动浏览器里存的东西 */
function tidyMedia() {
  const used = mediaInUse();
  for (const id in MEDIA) if (!used.has(id)) dropMedia(id);
  if (!S.demo) pruneKept(used);
}
/* 这一句写着要用的每一张，不管文件还在不在 */
const allIds = x => (x.bg ? [x.bg, ...(x.bgs || [])] : []);
/* 整首歌用到的全部照片和视频 */
const mediaIds = () =>
  new Set([
    ...[S, S.base, ...S.outs.map(o => o.look)].flatMap(q => (q ? q.lines.flatMap(allIds) : [])),
    ...S.lines.map(x => x.icon).filter(v => v && ownPic(v)),
    ...(S.logo.img ? [S.logo.img] : []),
    ...(/^m/.test(S.cover) ? [S.cover] : [])
  ]);
/* 一段可以放好几张（bg 是第一张，bgs 是其余的），按拍子轮流出现 */
const idsOf = x => {
    const l = x && S.lines[x.i];
    return l ? allIds(l).filter(id => MEDIA[id]) : [];
  },
  panOf = x => {
    const l = S.lines[x.i],
      n = idsOf(x).length;
    return PANS[l.pan] ? l.pan : n > 1 ? ['beat', 'album', 'film'][x.sec % 3] : x.cho ? 'beat' : ['push', 'deep'][x.sec % 2];
  };
/* 这一段在哪几个时间点换照片。自己拖过的用自己的（bgt），没拖过的每几拍换一次 */
const swapMemo = new WeakMap();
function swapsOf(x) {
  const per = PANS[panOf(x)].per,
    own = per < 1e8 && S.lines[x.i].bgt,
    m = swapMemo.get(x);
  if (m && m.per === per && m.own === own && m.beats === beats) return m.A;
  const A = [];
  if (own) A.push(...own.filter(t => t > x.s0 + 0.05));
  else for (let k = beatAt(x.s0 + 0.02).n + per; k < beats.length && beats[k] < x.s1 + 3; k += per) A.push(beats[k]);
  swapMemo.set(x, { per, own, beats, A });
  return A;
}
const turnOf = (x, t) => swapsOf(x).filter(q => q <= t).length;
function mediaOf(x, t) {
  const A = idsOf(x);
  return A.length ? MEDIA[A[t == null || A.length < 2 ? 0 : turnOf(x, t) % A.length]] : null;
}
/* 视频从这一段的开头播起，从选好的那一秒放，放完了回到那一秒；和歌是同一个文件的，跟整首歌走 */
const vinOf = (l, m) => (l && l.vin && l.vin[m.id] ? clamp(l.vin[m.id], 0, Math.max(0, m.v.duration - 0.5)) : 0),
  loopT = (m, x, t) => {
    if (S.film && m === MEDIA[S.film]) return (Math.max(0, t) + (S.seg ? S.seg.a : 0)) % m.v.duration;
    const a = vinOf(S.lines[x.i], m);
    return a + (Math.max(0, t - x.s0) % (m.v.duration - a));
  };
/* 预览时让视频跟着歌走 */
function syncMedia(x, t) {
  const m = mediaOf(x, t);
  for (const k in MEDIA) {
    const o = MEDIA[k];
    if (o.v && o !== m && !o.v.paused) o.v.pause();
  }
  if (!m || !m.v) return;
  const v = m.v,
    w = loopT(m, x, t),
    d = Math.abs(v.currentTime - w),
    off = Math.min(d, v.duration - d);
  if (playing) {
    v.playbackRate = rate;
    if (off > 0.3) v.currentTime = w;
    if (v.paused) v.play().catch(() => {});
  } else {
    if (!v.paused) v.pause();
    if (off > 0.05 && !v.seeking) v.currentTime = w;
  }
}
function closeReel(m) {
  if (m.reel) m.reel.close();
  m.reel = m.now = null;
}
const closeReels = () => Object.values(MEDIA).forEach(closeReel);
/* 准备好第 t 秒的视频画面，保证和声音严格对齐。
   seq 为真表示一帧一帧往下要（导出），用 reel.js 顺着解；解不了的，和只要一帧的（封面），让播放器跳过去 */
async function mediaAt(t, seq) {
  const x = lineAt(t) || show[0],
    m = mediaOf(x, t);
  if (!m || !m.v) return;
  const v = m.v,
    w = Math.min(loopT(m, x, t), v.duration - 0.02);
  if (!v.paused) v.pause();
  if (seq && !m.slow)
    try {
      m.reel = m.reel || (await openReel(m.file, m.w, m.h));
      m.now = await m.reel.at(w);
      return;
    } catch (e) {
      console.warn(e);
      closeReel(m);
      m.slow = true;
    }
  if (Math.abs(v.currentTime - w) < 0.004) return;
  await new Promise(ok => {
    const f = () => {
        clearTimeout(z);
        v.removeEventListener('seeked', f);
        ok();
      },
      z = setTimeout(f, 2000);
    v.addEventListener('seeked', f);
    v.currentTime = w;
  });
}
/* 这一句用的是不是黑底、绿幕。是的话四角压暗、颗粒、闪白都不加，底色才干净 */
const keyed = x => !!SCENES[x.st].key && !mediaOf(x);
/* 照片露出哪一部分，两个数从 0 到 1，0 是最左、最上。在预览上拖过的记在这一句的 foc 里，每张各记各的；
   bgy 是早先只有上、中、下三档时留下的，旧项目还认 */
const OLD_Y = { top: 0.12, mid: 0.5, low: 0.88 },
  picAt = (l, q, auto) => l.foc?.[q.id] || auto || [0.5, OLD_Y[l.bgy] ?? 0.4];
function photo(x, L, t, b) {
  const m = mediaOf(x, t),
    W = cv.width,
    H = cv.height,
    Ln = S.lines[x.i],
    P = PANS[panOf(x)],
    k = turnOf(x, t),
    b0 = k ? swapsOf(x)[k - 1] : x.s0;
  blurred(Ln.blur ?? S.blur, () => {
    g.save();
    P.draw(m, W, H, {
      all: idsOf(x).map(id => MEDIA[id]),
      p: clamp((t - x.s0) / Math.max(4, x.s1 - x.s0)),
      dir: x.sec % 3,
      at: (q, auto) => picAt(Ln, q, auto),
      b,
      k,
      a: Math.max(0, t - b0),
      t
    });
    g.restore();
  });
  toneOver();
  const d = Ln.dim ?? S.dim,
    s = g.createLinearGradient(0, 0, 0, H);
  s.addColorStop(0, `rgba(8,6,10,${d * 0.55})`);
  s.addColorStop(0.5, `rgba(8,6,10,${d})`);
  s.addColorStop(1, `rgba(8,6,10,${Math.min(0.95, d * 1.35)})`);
  g.fillStyle = s;
  g.fillRect(0, 0, W, H);
  const text = () =>
    lyric(L, t, b, {
      id: 'p',
      k: SCENES[x.st].font,
      y: H * (W > H ? 0.54 : 0.6),
      mw: W * 0.84,
      mh: H * (W > H ? 0.6 : 0.46),
      lh: 1.06,
      max: 280,
      kind: 'rise',
      col: '#ffffff',
      hi: '#ffd76a',
      tc: '#ffe9c7',
      halo: '#1a1418',
      shade: 1,
      ic: { a: '#ffd76a', b: '#ffffff', c: '#e4572e' }
    });
  if (!S.blend || !L) {
    text();
    return;
  }
  /* 照片的光影落一点在字上，字才像在照片里 */
  const c = onSheet('ink', () => {
    text();
    onInk(() => {
      g.globalAlpha = 0.15;
      g.globalCompositeOperation = 'source-atop';
      crop(m, 0, 0, W, H, 0.5, 0.4, 1.1);
    });
  });
  castInk(c, '#000000', 26, 0, 8, 0.5);
  lay(c);
}
