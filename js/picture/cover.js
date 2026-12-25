/* 专辑封面：封面的颜色化成一片慢慢流动的光当背景，封面本身是一张带圆角的卡片。
   没有封面时，用歌名的第一个字现画一张顶上 */
const coverPic = () => MEDIA[S.cover] || null;
let noCover = { key: '', m: null };
function coverOr() {
  const m = coverPic();
  if (m) return m;
  const n = (S.ttl || '♪').trim(),
    ch = [...n].find(c => /[\p{L}\p{N}]/u.test(c)) || '♪',
    key = n + fontKey();
  if (noCover.key === key) return noCover.m;
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    /* 同一首歌总是同一种颜色 */
    h = 200 + ([...n].reduce((a, q) => (a * 31 + q.codePointAt(0)) % 9973, 7) % 170),
    s = x.createLinearGradient(0, 0, 600, 600);
  c.width = c.height = 600;
  s.addColorStop(0, `hsl(${h} 44% 58%)`);
  s.addColorStop(1, `hsl(${(h + 48) % 360} 46% 32%)`);
  x.fillStyle = s;
  x.fillRect(0, 0, 600, 600);
  x.fillStyle = '#ffffff26';
  x.beginPath();
  x.arc(470, 130, 210, 0, 7);
  x.fill();
  x.fillStyle = '#ffffffeb';
  x.font = trFont(300);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(ch.toUpperCase(), 300, 318);
  noCover = { key, m: { b: c, w: 600, h: 600 } };
  return noCover.m;
}
/* 一张封面要预先算好的两样：moods 模糊的颜色，card 圆角带影子的卡片。封面不换就只算一次 */
const coverMemo = new WeakMap();
const memoOf = m => coverMemo.get(m) || (coverMemo.set(m, {}), coverMemo.get(m));
function moodOf(m) {
  const M = memoOf(m);
  if (M.mood) return M.mood;
  const N = 12,
    a = document.createElement('canvas'),
    x = a.getContext('2d', { willReadFrequently: true }),
    k = Math.min(m.w, m.h);
  a.width = a.height = 96;
  x.imageSmoothingQuality = 'high';
  x.drawImage(pic(m), (m.w - k) / 2, (m.h - k) / 2, k, k, 0, 0, 96, 96);
  /* 缩成 12 × 12 块颜色，每块取平均 */
  const d = x.getImageData(0, 0, 96, 96).data,
    P = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const s = [0, 0, 0];
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) for (let c = 0; c < 3; c++) s[c] += d[((j * 8 + v) * 96 + i * 8 + u) * 4 + c];
      P.push(toLab(s.map(q => q / 64)));
    }
  /* 白字要看得清：整体压到偏暗，太亮的封面压得多，太暗的提一点；颜色浓一点才不发灰。
     黄色压暗会变成橄榄绿，往橙色那边挪 */
  const mid = P.reduce((q, p) => q + p[0], 0) / P.length,
    s = document.createElement('canvas');
  s.width = s.height = N;
  const y = s.getContext('2d'),
    im = y.createImageData(N, N);
  P.forEach(([L, A, B], i) => {
    const l = clamp(0.37 + (L - mid) * 0.42, 0.22, 0.5),
      c = Math.hypot(A, B) * 1.2;
    let h = Math.atan2(B, A);
    if (h > 0.95 && h < 2) h = 0.95 + (h - 0.95) * 0.2;
    im.data.set([...toRgb([l, Math.cos(h) * c, Math.sin(h) * c]), 255], i * 4);
  });
  y.putImageData(im, 0, 0);
  /* 分两次放大，边界就化开了 */
  const up = (c, n) => {
      const o = document.createElement('canvas'),
        q = o.getContext('2d');
      o.width = o.height = n;
      q.imageSmoothingQuality = 'high';
      q.drawImage(c, 0, 0, n, n);
      return o;
    },
    full = up(up(up(s, 40), 120), 360),
    /* 圆的一团，边上透明，叠上去看不出边 */
    blob = up(full, 360),
    q = blob.getContext('2d'),
    r = q.createRadialGradient(180, 180, 0, 180, 180, 180);
  r.addColorStop(0, '#000');
  r.addColorStop(0.45, '#000c');
  r.addColorStop(1, '#0000');
  q.globalCompositeOperation = 'destination-in';
  q.fillStyle = r;
  q.fillRect(0, 0, 360, 360);
  return (M.mood = { full, blob });
}
function coverCard(m, z) {
  const M = memoOf(m),
    n = Math.round(z);
  if (M.card && M.n === n) return M.card;
  const e = Math.round(n * 0.16),
    c = document.createElement('canvas'),
    x = c.getContext('2d'),
    k = Math.min(m.w, m.h),
    r = n * 0.045;
  c.width = c.height = n + e * 2;
  x.imageSmoothingQuality = 'high';
  x.fillStyle = '#000';
  x.shadowColor = '#00000085';
  x.shadowBlur = n * 0.1;
  x.shadowOffsetY = n * 0.035;
  x.beginPath();
  x.roundRect(e, e, n, n, r);
  x.fill();
  x.shadowColor = 'transparent';
  x.save();
  x.clip();
  x.drawImage(pic(m), (m.w - k) / 2, (m.h - k) / 2, k, k, e, e, n, n);
  x.restore();
  Object.assign(M, { card: c, n, e });
  return c;
}
/* 流动的底：最下面一张铺满，慢慢转；上面三团往不同方向飘。只和时间有关，预览和导出一样 */
function coverFlow(m, t, b) {
  const W = cv.width,
    H = cv.height,
    D = Math.hypot(W, H),
    { full, blob } = moodOf(m);
  g.save();
  g.imageSmoothingQuality = 'high';
  g.translate(W / 2, H / 2);
  g.save();
  g.rotate(t * 0.045);
  g.drawImage(full, -D * 0.56, -D * 0.56, D * 1.12, D * 1.12);
  g.restore();
  [
    [0.3, 0.24, 1.15, -0.07, 0.75, 0],
    [-0.34, -0.2, 1, 0.09, 0.65, 2.1],
    [0.06, -0.32, 0.8, -0.12, 0.5, 4.2]
  ].forEach(([x, y, z, v, a, p]) => {
    g.save();
    g.globalAlpha *= a;
    g.translate(W * (x + 0.13 * Math.sin(t * 0.17 + p)), H * (y + 0.14 * Math.cos(t * 0.13 + p * 1.7)));
    g.rotate(p + t * v);
    const s = D * z * (1 + 0.015 * b.p);
    g.drawImage(blob, -s / 2, -s / 2, s, s);
    g.restore();
  });
  g.restore();
}
/* 封面和下面的歌名、歌手。x y 是封面正中，z 是边长，字最宽到 w */
function coverBox(m, x, y, z, w, b) {
  const c = coverCard(m, z),
    { n, e } = memoOf(m),
    k = (z / n) * (1 + 0.006 * b.p),
    s = (n + e * 2) * k;
  g.drawImage(c, x - s / 2, y - s / 2, s, s);
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  /* 太长先缩一点，还放不下就截断 */
  const put = (v, f, dy, col) => {
    v = (v || '').trim();
    if (!v) return;
    g.font = trFont(f);
    const q = Math.max(0.72, Math.min(1, w / g.measureText(v).width));
    g.font = trFont(f * q);
    if (g.measureText(v).width > w) {
      let a = [...v];
      while (a.length > 1 && g.measureText(a.join('') + '…').width > w) a.pop();
      v = a.join('').trim() + '…';
    }
    g.fillStyle = col;
    g.fillText(v, x, y + z / 2 + dy);
  };
  put(S.ttl, z * 0.088, z * 0.145, '#ffffff');
  put(S.sub, z * 0.058, z * 0.245, '#ffffffa6');
  g.restore();
}
/* 选了带色调的配色，照片和封面都蒙上那个颜色 */
function toneOver() {
  const T = theme();
  if (!T.tone) return;
  g.save();
  g.globalCompositeOperation = 'color';
  g.globalAlpha = T.tone[1];
  g.fillStyle = 'rgb(' + hex(T.tone[0]) + ')';
  g.fillRect(0, 0, cv.width, cv.height);
  g.restore();
}
