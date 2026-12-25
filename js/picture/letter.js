/* 竖格信笺：一段歌词从右往左一列列写下去，前面写过的留在纸上，像在写一封信 */
function letterGrid() {
  const W = cv.width,
    H = cv.height,
    v = W > H,
    n = v ? 9 : 6,
    x0 = W * (v ? 0.075 : 0.07),
    y0 = H * (v ? 0.095 : 0.07),
    w = W - x0 * 2,
    h = H - y0 * 2 - (v ? H * 0.02 : 0),
    cw = w / n,
    z = Math.min(cw * 0.76, h / (v ? 7.4 : 12));
  return { n, x0, y0, w, h, cw, z, per: Math.floor((h - z * 0.3) / (z * 1.06)) };
}
/* 一句占几列、从第几列开始、在第几张纸上 */
function letterPlan(L, G) {
  const A = show.filter(s => s.sec === L.sec),
    R = [];
  let c = 0,
    pg = 0;
  for (const s of A) {
    const cell = s.W.map(w => (isC(w.w) ? [...noPunct(w.w)].length : Math.max(1, Math.round((w.w.length * 0.52 + 0.5) * 2) / 2))),
      I = [];
    let r = 0,
      k = 0;
    s.W.forEach((w, i) => {
      if (!hasWord(w.w)) return; /* 单独的标点不占格子 */
      /* 一个词尽量写在同一列里 */
      let run = cell[i];
      for (let j = i + 1; j < s.W.length && s.W[j].gl; j++) run += cell[j];
      if (r && (r + cell[i] > G.per || (!w.gl && run <= G.per && r + run > G.per))) {
        k++;
        r = 0;
      }
      I.push({ w, k, r, n: cell[i] });
      r += cell[i];
    });
    if (c && c + k + 1 > G.n) {
      c = 0;
      pg++;
    }
    R.push({ s, I, c, pg, i: s.i });
    c += k + 1;
  }
  return R;
}
const writeLetter = (L, ...a) => withInk(inkFor(L), () => letterOn(L, ...a));
function letterOn(L, t, G, q) {
  const f = fxOf(L, 'strokes');
  if (f.ly !== 'column' && f.id !== 'none') return false;
  if (L.W.filter(w => isC(w.w)).length < L.W.length * 0.5 || L.W.some(w => !isC(w.w) && w.w.length > G.per * 1.6)) return false;
  const P = letterPlan(L, G),
    me = P.find(p => p.i === L.i),
    z = G.z,
    colOf = L => inkOf(L) || (voice(L, q.col) || [q.col])[0],
    col = colOf(L),
    /* 字写在格子里，放大也只能到格子边 */
    fat = p => clamp(inkSize(p.s), 0.5, 1.18),
    at = (p, m = fat(p)) =>
      p.I.map(o => ({
        w: o.w,
        s: noPunct(o.w.w),
        x: G.x0 + G.w - (p.c + o.k + 0.5) * G.cw,
        y: G.y0 + z * 0.2 + (o.r + o.n / 2) * z * 1.06,
        q: (isC(o.w.w) ? z * [...noPunct(o.w.w)].length : o.n * z) * m,
        c: isC(o.w.w),
        r: isC(o.w.w) ? 0 : Math.PI / 2,
        m
      }));
  if (!me) return false;
  pen.shade = 0;
  pen.accent = [q.ic.a, contrast(q.ic.a)];
  /* 前面写过的 */
  for (const p of P) {
    if (p.pg !== me.pg || p.i >= L.i || p.s.t > L.t) continue;
    g.save();
    g.globalAlpha *= 0.42;
    withInk(inkFor(p.s), () => {
      for (const rim of rimOf() ? [rimOf(), null] : [null])
        for (const o of at(p)) {
          pen.rim = rim;
          word(o, q.k, z, 1e6, 0, 0, { mo: 'pop', lk: f.lk }, colOf(p.s), 0, 1);
        }
    });
    g.restore();
  }
  const I = at(me),
    x0 = Math.min(...I.map(o => o.x)) - G.cw / 2,
    x1 = Math.max(...I.map(o => o.x)) + G.cw / 2,
    y0 = G.y0,
    y1 = Math.max(...I.map(o => o.y + (o.r ? o.q : z) / 2)),
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    J = I.map(o => ({ ...o, x: o.x - cx, y: o.y - cy }));
  spotAt(L, { items: J, z }, cx, cy, q.k, col, '');
  pen.spot.pos.s /= sizeUp(L);
  withPos(
    L,
    cx,
    cy,
    { x: x0 - cx, y: y0 - cy, w: x1 - x0, h: y1 - y0 },
    () => {
      const one = (o, i) => {
        const nx = L.W[i + 1];
        word(o, q.k, z, t, cx, cy, f, col, i, Math.max(0.08, Math.min(1.2, (nx ? nx.t : L.end - 0.1) - o.w.t)));
      };
      pen.rim = rimOf();
      if (pen.rim) J.forEach(one);
      pen.rim = null;
      J.forEach(one);
      const e = lastOf(L.W).t,
        r = z * 0.36;
      if (L.fin && t > e) {
        const o = lastOf(J);
        signSeal(
          cx + o.x,
          Math.min(cy + o.y + (o.r ? o.q : z) / 2 + r * 1.5, G.y0 + G.h - r * 1.3),
          r,
          t - e - Math.min(0.5, Math.max(0.1, (L.end - e) * 0.35))
        );
      }
    },
    1
  );
  if (L.tr) tr(L, cv.width > cv.height ? cv.height * 0.945 : G.y0 + G.h + 48, q.tc, cv.width * 0.8);
  return true;
}
