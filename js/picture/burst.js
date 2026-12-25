/* 副歌大场面：上一句的字炸成碎片，飞过去拼成副歌的第一句。每个词在自己唱到的那一刻拼好 */
const burstMemo = new WeakMap(),
  BN = 26; /* 每个词大约多少片，按面积再加 */
/* 把一句词摆在画面上的样子缩小了看，取出字上的点 */
const dotsOf = (P, word_) => withInk(P.ink, () => dotsIn(P, word_));
function dotsIn(P, word_) {
  const q = 5,
    w = Math.ceil(cv.width / q),
    h = Math.ceil(cv.height / q),
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }),
    out_ = [];
  const o_ = P.items.filter(o => !word_ || o.w === word_);
  x.scale(1 / q, 1 / q);
  x.translate(P.pos.x * cv.width + P.x, P.pos.y * cv.height + P.y);
  x.scale(P.pos.s, P.pos.s);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const o of o_) {
    x.save();
    x.translate(o.x, o.y);
    if (o.r) x.rotate(o.r);
    x.font = font(fk(P.k), P.z * (o.m || 1) * sizeOf(o.w), o.c);
    x.fillText(o.w.w, 0, 0);
    x.restore();
  }
  const d = x.getImageData(0, 0, w, h).data;
  for (let y = 0; y < h; y += 1) for (let i = 0; i < w; i += 1) if (d[(y * w + i) * 4 + 3] > 120) out_.push([(i + 0.5) * q, (y + 0.5) * q]);
  return out_;
}
const thin = (A, n, s) => {
  if (A.length <= n) return A;
  const r = [];
  for (let i = 0; i < n; i++) r.push(A[Math.floor(((i + rnd(s + i)) / n) * A.length)]);
  return r;
};
/* look(L, t) 让 frame.js 把这句画一遍并告诉我们字摆在哪 */
function prepBurst(p, x, look) {
  const id = cv.width + '|' + fontKey(),
    m = burstMemo.get(x);
  if (m && m.id === id && m.p === p) return m;
  const P1 = look(x, Math.min(x.end - 0.15, x.t + 0.05)),
    live = p && x.t - p.end < 1.2,
    P0 = live ? look(p, p.end - 0.2) : null,
    from = P0 ? dotsOf(P0).sort((a, b) => a[0] - b[0]) : [],
    r = { id, p, a: Math.max(p ? lastOf(p.W).t + 0.3 : 0, x.t - 0.85), W: [], live: !!from.length };
  r.a = Math.min(r.a, x.t - 0.25);
  if (P1) {
    const I = P1.items.filter(o => o.w.t < x.t + 2.2),
      T = I.map(o => ({ o, D: dotsOf(P1, o.w) })),
      sum = T.reduce((a, q) => a + q.D.length, 0) || 1,
      N = 1150;
    T.forEach(({ o, D }, i) => {
      const n = Math.min(420, Math.max(BN, Math.round((N * D.length) / sum)));
      r.W.push({
        t: o.w.t,
        D: thin(D, n, i * 31).map((q, k) => {
          const s = i * 997 + k,
            u = rnd(s),
            f = from.length ? from[Math.floor(((i + u) / T.length) * from.length)] : null,
            e = rnd(s + 0.3) * 6.283,
            R = Math.hypot(cv.width, cv.height) * 0.62;
          return {
            x: q[0],
            y: q[1],
            fx: f ? f[0] : cv.width / 2 + Math.cos(e) * R,
            fy: f ? f[1] : cv.height / 2 + Math.sin(e) * R,
            e,
            v: 0.35 + 0.65 * rnd(s + 0.7),
            s
          };
        })
      });
    });
    for (const o of I) o.w.snap = true; /* 碎片拼好就是这个字，不再另外做出场动作 */
    r.C = [P1.col, P0 ? P0.col : P1.col, P1.ac, '#ffffff'];
  }
  burstMemo.set(x, r);
  return r;
}
function drawBurst(B, t) {
  const M = Math.min(cv.width, cv.height);
  if (t < B.a) return;
  g.save();
  for (const w of B.W) {
    const T = Math.max(0.22, w.t - B.a - 0.05),
      u = Math.min(1, (t - B.a) / T);
    if (t > w.t + 0.35) continue;
    if (t < w.t) {
      const b = out(u / 0.45),
        p_ = clamp((u - 0.22) / 0.72),
        q = p_ * p_ * (3 - 2 * p_);
      for (const d of w.D) {
        const far_ = M * 0.55 * d.v * b * (1 - q),
          sw = d.e + u * 2.4 * (d.s % 2 ? 1 : -1),
          x = d.fx + (d.x - d.fx) * q + Math.cos(sw) * far_,
          y = d.fy + (d.y - d.fy) * q + Math.sin(sw) * far_ * 0.8,
          s = M * (0.004 + 0.007 * rnd(d.s + 0.1)) * (1 - 0.35 * q);
        g.fillStyle = B.C[q > 0.9 || d.s % 9 < 4 ? 0 : d.s % 9 < 5 ? 1 : d.s % 9 < 8 ? 2 : 3];
        g.globalAlpha = B.live ? 1 : clamp(u / 0.15);
        g.save();
        g.translate(x, y);
        g.rotate(d.e + u * 9 * (1 - q));
        g.fillRect(-s, -s * 0.6, s * 2, s * 1.2);
        g.restore();
      }
    } else {
      /* 拼好的一瞬间，往外溅一圈 */
      const a = (t - w.t) / 0.35;
      g.globalAlpha = 0.8 * (1 - a);
      w.D.forEach((d, i) => {
        if (i % 4) return;
        const r = M * 0.09 * out(a) * d.v,
          s = M * 0.004 * (1 - a);
        g.fillStyle = B.C[i % 3 ? 3 : 2];
        g.fillRect(d.x + Math.cos(d.e) * r - s, d.y + Math.sin(d.e) * r - s, s * 2, s * 2);
      });
    }
  }
  g.restore();
}
