/* 没有歌词的地方画什么：前奏、间奏跟着音乐跳的图形，开唱前的倒数圆点，结尾的片尾字。
   背景画自己时，没歌词也会走到 lyric(null, …)，那里转到 gapArt，所以颜色和位置都跟着背景走 */
let GAPS = [];
const GAP_MIN = 4,
  OUT_MIN = 3;
function findGaps() {
  GAPS = [];
  if (!show.length || !buf) return;
  let p = 0,
    n = 0;
  show.forEach((s, i) => {
    if (s.t - p >= GAP_MIN) GAPS.push({ a: p, b: s.t, kind: i ? 'mid' : 'intro', n: n++ });
    p = Math.max(p, s.end);
  });
  if (dur - p >= OUT_MIN) GAPS.push({ a: p, b: dur, kind: 'out', n: n++ });
}
bus.on('built', findGaps);
/* 片头字最多停这么久，之后让给跳动的图形 */
const titleEnd = () => {
  const G = GAPS[0];
  return G && G.kind === 'intro' && S.gap !== 'off' && G.b > 9 ? 6 : 1e9;
};
/* 第 k 条频带（0 到 1）在 t 秒有多响。节拍分析时顺手记下来的 */
function band(k, t) {
  if (!BANDS) return 0.3;
  const x = clamp(t * BANDS.fps, 0, BANDS.n - 1.001),
    i = x | 0,
    f = x - i,
    N = BANDS.N,
    q = clamp(k) * (N - 1),
    j = q | 0,
    h = q - j,
    at = (i, j) => BANDS.d[i * N + Math.min(N - 1, j)] / 255;
  return (at(i, j) * (1 - h) + at(i, j + 1) * h) * (1 - f) + (at(i + 1, j) * (1 - h) + at(i + 1, j + 1) * h) * f;
}
const ARTS = {
  bars: {
    n: '跳动的柱子',
    draw(t, b, q, w, h) {
      const N = cv.width > cv.height ? 48 : 30,
        s = w / N;
      for (let i = 0; i < N; i++) {
        const k = Math.abs(i - (N - 1) / 2) / (N / 2),
          v = band(k, t),
          H = Math.max(s * 0.55, v ** 1.5 * h * 0.95);
        g.fillStyle = v > 0.72 ? q.ic.a : q.col;
        g.beginPath();
        g.roundRect(-w / 2 + i * s + s * 0.22, -H / 2, s * 0.56, H, s * 0.28);
        g.fill();
      }
    }
  },
  ring: {
    n: '跳动的圆环',
    draw(t, b, q, w, h) {
      const R = Math.min(w, h) * 0.27,
        N = 64;
      g.rotate(t * 0.12);
      g.lineCap = 'round';
      g.lineWidth = R * 0.055;
      for (let i = 0; i < N; i++) {
        const v = band(Math.abs((i / N) * 2 - 1), t),
          a = (i / N) * 6.2832,
          r = R * 1.16,
          e = r + Math.max(0.02, v ** 1.6) * R * 0.72;
        g.strokeStyle = i % 4 ? q.col : q.ic.a;
        g.beginPath();
        g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        g.lineTo(Math.cos(a) * e, Math.sin(a) * e);
        g.stroke();
      }
      const p = R * (0.82 + 0.14 * b.p);
      g.fillStyle = q.ic.a;
      g.beginPath();
      g.arc(0, 0, p, 0, 7);
      g.fill();
      g.rotate(-t * 0.12);
      const c = contrast(q.ic.a),
        z = R * 0.5;
      g.strokeStyle = g.fillStyle = c;
      g.lineWidth = z * 0.16;
      g.beginPath();
      g.moveTo(-z * 0.28, z * 0.55);
      g.lineTo(-z * 0.28, -z * 0.62);
      g.lineTo(z * 0.56, -z * 0.8);
      g.lineTo(z * 0.56, z * 0.36);
      g.stroke();
      for (const [x, y] of [
        [-z * 0.5, z * 0.55],
        [z * 0.34, z * 0.36]
      ]) {
        g.beginPath();
        g.ellipse(x, y, z * 0.27, z * 0.2, -0.3, 0, 7);
        g.fill();
      }
    }
  },
  wave: {
    n: '起伏的波浪',
    draw(t, b, q, w, h) {
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (let j = 2; j >= 0; j--) {
        const A = (0.12 + band([0.05, 0.35, 0.7][j], t) ** 1.3) * h * [0.42, 0.32, 0.24][j];
        g.strokeStyle = j === 1 ? q.ic.a : q.col;
        g.globalAlpha *= j ? 0.75 : 1;
        g.lineWidth = Math.max(7, h * [0.045, 0.034, 0.026][j]);
        g.beginPath();
        for (let i = 0; i <= 80; i++) {
          const x = i / 80,
            e = Math.sin(x * Math.PI) ** 1.5;
          g.lineTo((x - 0.5) * w, Math.sin(x * (9 + j * 4) + t * (2.4 + j)) * A * e);
        }
        g.stroke();
      }
    }
  },
  dots: {
    n: '闪动的点阵',
    draw(t, b, q, w, h) {
      const C = cv.width > cv.height ? 20 : 12,
        s = w / C,
        R = Math.max(3, Math.min(7, Math.round(h / s)) | 1),
        m = (R - 1) / 2;
      for (let i = 0; i < C; i++) {
        const v = band(Math.abs(i - (C - 1) / 2) / (C / 2), t) ** 1.7 * (m + 1);
        for (let j = 0; j < R; j++) {
          const d = Math.abs(j - m),
            k = clamp(v - d + 0.35);
          g.fillStyle = d > m * 0.6 ? q.ic.a : q.col;
          g.beginPath();
          g.arc((i - (C - 1) / 2) * s, (j - m) * s, s * (0.07 + 0.3 * k), 0, 7);
          g.fill();
        }
      }
    }
  },
  name: {
    n: '滚动的歌名',
    draw(t, b, q, w, h) {
      /* 有边框的背景里，只在框内滚动 */ if (q.mw < cv.width * 0.8) {
        g.beginPath();
        g.rect(-q.mw * 0.53, -h, q.mw * 1.06, h * 2);
        g.clip();
      }
      const s = S.ttl || '',
        k = fk(q.k),
        c = isC(s),
        z = Math.min(h * 0.46, cv.height * 0.2),
        W = cv.width;
      g.font = font(k, z, c);
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      const u = g.measureText(s).width + z * 0.6;
      for (const [y, d] of [
        [-z * 0.56, 1],
        [z * 0.56, -1]
      ]) {
        let x = -((t * z * 0.55 * d) % u) - W / 2 - u;
        for (let i = 0; x < W / 2; x += u, i++) {
          g.save();
          g.translate(x, y);
          if ((i + (d > 0 ? 0 : 1)) % 2) {
            g.lineJoin = 'round';
            g.lineWidth = Math.max(3, z * 0.03);
            g.strokeStyle = q.col;
            g.strokeText(s, 0, 0);
          } else {
            g.fillStyle = d > 0 ? q.col : q.ic.a;
            g.fillText(s, 0, 0);
          }
          g.restore();
        }
      }
    }
  }
};
const artList = () => Object.keys(ARTS).filter(k => k !== 'name' || (S.ttl && S.ttl.length < 40));
function gapArt(t, b, q) {
  const G = GAPS.find(x => t >= x.a && t < x.b);
  if (!G || S.gap === 'off') return;
  const W = cv.width,
    H = cv.height,
    u = t - G.a,
    left = G.b - t;
  if (q.shade) pen.shade = q.shade;
  pen.accent = q.ac || [q.ic.a, contrast(q.ic.a)];
  const card = G.kind === 'out' && S.endt ? Math.max(G.a + 0.5, G.b - 8) : 1e9,
    y = q.y,
    h = q.mh * 0.8,
    w = Math.min(q.mw, W * 0.86),
    t0 = G.kind === 'intro' ? Math.min(titleEnd(), 1e8) + 0.3 : G.a + 0.35,
    t1 = Math.min(G.b - 0.1, card - 0.2);
  /* 间奏长的时候，每 12 秒换一种图形 */
  if (t >= t0 && t < t1) {
    const L = artList(),
      v = t - t0,
      n = Math.floor(v / 12),
      f = v - n * 12,
      id = S.gap && ARTS[S.gap] && L.includes(S.gap) ? S.gap : L[(G.n * 2 + n + (S.fseed || 0)) % L.length],
      one = id === S.gap;
    g.save();
    g.globalAlpha *=
      clamp((one ? v : f) / 0.5) * clamp((t1 - t) / 0.3) * (one || t1 - (t0 + n * 12) < 12.4 ? 1 : clamp((12 - f) / 0.4));
    g.translate(W / 2, y);
    ARTS[id].draw(t, b, q, w, h);
    g.restore();
  }
  /* 开唱前三拍，圆点一个个亮起来 */
  if (G.kind !== 'out') {
    let bl = beats.length > 1 ? (beats[beats.length - 1] - beats[0]) / (beats.length - 1) : 0.6;
    if (bl < 0.45) bl *= 2;
    const r = Math.min(W, H) * 0.016,
      Y = Math.min(H * 0.94, G.kind === 'intro' && t < titleEnd() ? H * 0.93 : y + h / 2 + r * 4.5);
    if (left < bl * 3.6)
      for (let i = 0; i < 3; i++) {
        const a = bl * (3 - i) - left,
          s = a > 0 ? back(a / 0.2) : 0,
          x = W / 2 + (i - 1) * r * 5;
        g.save();
        g.globalAlpha *= clamp((bl * 3.6 - left) / 0.2);
        g.strokeStyle = q.col;
        g.lineWidth = r * 0.3;
        g.beginPath();
        g.arc(x, Y, r, 0, 7);
        g.stroke();
        if (s > 0) {
          g.fillStyle = q.ic.a;
          g.beginPath();
          g.arc(x, Y, r * 1.35 * s, 0, 7);
          g.fill();
          g.lineWidth = r * 0.18;
          g.stroke();
        }
        g.restore();
      }
  }
  /* 片尾 */
  if (t >= card) {
    const E = toks(S.endt).map((w_, i) => ({ ...w_, t: card + i * 0.12 })),
      k = fk(q.k),
      c = fit('END' + S.endt + q.k, E, k, w, h * 0.6, 1.05, 220),
      f = { mo: 'rise', lk: 'plain', ly: 'block' };
    c.items.forEach((o, i) =>
      word({ ...o, w: { ...o.w, t: card + i * 0.1 } }, k, c.z, t, W / 2, y - (S.ttl ? h * 0.08 : 0), f, q.col, i, 0.5)
    );
    if (S.ttl) {
      let z = Math.min(46, h * 0.12);
      g.save();
      g.font = trFont(z);
      const m = g.measureText(S.ttl).width;
      if (m > w) g.font = trFont((z * w) / m);
      g.globalAlpha *= clamp((t - card - 0.5) / 0.5);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = q.tc || q.col;
      g.fillText(S.ttl, W / 2, y - (S.ttl ? h * 0.08 : 0) + c.h / 2 + 62);
      g.restore();
    }
  }
  pen.shade = 0;
}
