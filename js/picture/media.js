/* 自己的照片和视频：抠好的贴进画里，整张的当一幕的背景。文件存在浏览器里，不上传 */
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
/* 整首歌用到的全部照片、视频，不管文件还在不在 */
const mediaIds = () =>
  new Set([...S.mine, S.hero, ...S.lines.flatMap(x => [x.at, x.icon, x.swap?.id, ...Object.values(x.also || {})])].filter(ownPic));
/* 画的时候拿哪一份：now 是导出时解出来的那一帧 */
const pic = m => m.now || m.v || m.b;
/* 第 t 秒画面上有哪几段视频，各放到第几秒。从这一幕开头放起，放完了从头再来；和歌是同一个文件的，跟整首歌走 */
function filmsAt(t) {
  const R = new Map();
  for (const c of scenesAt(t)) {
    const m = MEDIA[c.pl];
    if (!m || !m.v || R.has(m)) continue;
    const a = c.pl === S.film ? Math.max(0, t) + (S.seg ? S.seg.a : 0) : Math.max(0, t - c.t);
    R.set(m, a % m.v.duration);
  }
  return R;
}
/* 预览时让视频跟着歌走 */
function syncMedia(t) {
  const R = filmsAt(t);
  for (const m of Object.values(MEDIA)) {
    const v = m.v,
      w = R.get(m);
    if (!v) continue;
    if (w == null) {
      if (!v.paused) v.pause();
      continue;
    }
    const d = Math.abs(v.currentTime - w),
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
}
function closeReel(m) {
  if (m.reel) m.reel.close();
  m.reel = m.now = null;
}
const closeReels = () => Object.values(MEDIA).forEach(closeReel);
/* 准备好第 t 秒的视频画面，保证和声音严格对齐。
   seq 为真表示一帧一帧往下要（导出），用 reel.js 顺着解；解不了的，和只要一帧的（封面），让播放器跳过去 */
async function mediaAt(t, seq) {
  for (const [m, at] of filmsAt(t)) {
    const v = m.v,
      w = Math.min(at, v.duration - 0.02);
    if (!v.paused) v.pause();
    if (seq && !m.slow)
      try {
        m.reel = m.reel || (await openReel(m.file, m.w, m.h));
        m.now = await m.reel.at(w);
        continue;
      } catch (e) {
        console.warn(e);
        closeReel(m);
        m.slow = true;
      }
    if (Math.abs(v.currentTime - w) < 0.004) continue;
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
}
