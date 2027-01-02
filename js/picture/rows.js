/* 字在固定位置的两种放法，画还是那幅画：S.mode 是 sub 底部字幕，ktv 双行。空着就是把字拼在画里，在 collage.js */
/* 一句话排成几行，字号固定，放不下就换行 */
function rowBox(L, z, mw) {
  const id = ['ROW', L.i, z | 0, mw | 0, cv.width, fontKey()].join('|');
  let c = cache.get(id);
  if (c) return c;
  const f = fit(id, L.W, mw, 1e6, 1.2, z),
    tz = L.tr ? z * 0.5 : 0;
  c = {
    z: f.z,
    items: f.items,
    w: Math.max(...f.items.map(o => o.x + o.q / 2)) - Math.min(...f.items.map(o => o.x - o.q / 2)),
    lh: f.h,
    tz,
    h: f.h + (tz ? tz * 1.45 : 0)
  };
  cache.set(id, c);
  return c;
}
/* 颜色从左往右扫过一个词。p 扫到几成，w 多宽，z 字号；a、b 是唱过的和没唱的颜色，k 是没唱的有多淡。边上留一点过渡，不是一刀切 */
function sweep(p, w, z, a, b, k) {
  const e = Math.min(z * 0.4, w * 0.5),
    x = -w / 2 + (w + e) * p,
    G = g.createLinearGradient(x - e, 0, x, 0);
  G.addColorStop(0, a);
  G.addColorStop(1, `rgba(${hex(b)},${k})`);
  return G;
}
/* 写一句。at(n) 返回第 n 个词唱到几成 p，唱过和没唱的颜色 c、c0，透明度 a、a0，译文的透明度 tr，up 有多突出 */
function rowText(L, c, x, y, mw, at) {
  const y0 = y - c.h / 2 + c.lh / 2;
  for (const edge of [1, 0])
    c.items.forEach((o, i) => {
      const v = at(i),
        part = !edge && v.p > 0 && v.p < 1;
      g.save();
      g.globalAlpha *= part ? v.a : v.a0 + (v.a - v.a0) * v.p;
      /* 唱到的字轻轻抬起来一点 */
      g.translate(x + o.x, y0 + o.y - c.z * 0.05 * ease(v.p) * v.up);
      g.font = font(c.z, o.c);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (edge) {
        g.lineJoin = 'round';
        g.lineWidth = c.z * 0.15;
        g.strokeStyle = '#000000d0';
        g.strokeText(o.w.w, 0, 0);
      } else {
        g.fillStyle = part ? sweep(v.p, o.q, c.z, v.c, v.c0, v.a0 / v.a) : v.p ? v.c : v.c0;
        g.fillText(o.w.w, 0, 0);
      }
      g.restore();
    });
  if (!c.tz) return;
  let tz = c.tz;
  g.save();
  g.globalAlpha *= at(0).tr;
  g.font = trFont(tz);
  const w = g.measureText(L.tr).width;
  if (w > mw) g.font = trFont((tz *= mw / w));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const Y = y0 + c.lh / 2 + c.tz * 0.85;
  g.lineJoin = 'round';
  g.lineWidth = tz * 0.18;
  g.strokeStyle = '#000000d0';
  g.strokeText(L.tr, x, Y);
  g.fillStyle = '#ffffff';
  g.fillText(L.tr, x, Y);
  g.restore();
}
/* 这句第 n 个词唱多久：到下一个词为止，最多算 1.2 秒；第 t 秒唱到几成 */
const holdOf = (L, n) => clamp((L.W[n + 1] ? L.W[n + 1].t : L.end - 0.1) - L.W[n].t, 0.08, 1.2),
  sungOf = (L, n, t) => clamp((t - L.W[n].t) / holdOf(L, n)),
  /* 唱到的字变成这种颜色里的重点色，深色的太暗就用亮黄 */
  hotInk = () => skinNow().cut.flat().find(c => isLight(c) && c !== skinNow().cut[1][0]) || '#ffd76a';
/* 按这一句人挪过的位置和大小来画，同时记下占了哪一块，拖动框用 */
function withPos(L, cx, cy, box, fn) {
  const p = posOf(L),
    X = cx + p.x * cv.width,
    Y = cy + p.y * cv.height;
  pen.box = { i: L.i, x: X + box.x * p.s, y: Y + box.y * p.s, w: box.w * p.s, h: box.h * p.s, cx: X, cy: Y };
  g.save();
  g.translate(X, Y);
  g.scale(p.s, p.s);
  g.translate(-cx, -cy);
  fn();
  g.restore();
}
/* 底部字幕：一句一条，唱到的字变色 */
function sub(t) {
  const L = lineAt(t);
  if (!L || t >= L.end) return;
  const W = cv.width,
    H = cv.height,
    z = Math.min(W, H) * 0.066 * S.size,
    mw = W * 0.86,
    c = rowBox(L, z, mw),
    /* 竖屏最下面是平台的按钮和文案，字幕放在它们上面 */
    y = H * ({ v: 0.77, p: 0.88, s: 0.9 }[shapeOf()] || 0.92) - c.h / 2;
  withPos(L, W / 2, y, { x: -c.w / 2, y: -c.h / 2, w: c.w, h: c.h }, () => {
    g.globalAlpha *= clamp((t - L.t + 0.02) / 0.1) * clamp((L.end - t) / 0.12);
    rowText(L, c, W / 2, y, mw, n => ({ p: sungOf(L, n, t), a: 1, a0: 1, c: hotInk(), c0: '#ffffff', up: 1, tr: 0.94 }));
  });
}
/* KTV 双行：一句靠左在上，一句靠右在下；唱到这一句的一半，上一句就换成下一句，所以总能提前看到。
   停得久了就从头排：两行一起出来，开口前三秒亮三个点，数着点开口。
   返回每一句在上面还是下面、什么时候出来、什么时候收走，lead 是要数点的那几句 */
const KTV_GAP = 5;
function ktvPlan() {
  const over = L => lastOf(L.W).t + holdOf(L, L.W.length - 1),
    R = [];
  let a = 0;
  show.forEach((L, i) => {
    if (i && L.t - over(show[i - 1]) > KTV_GAP) a = i;
    const n = i - a,
      free = a ? over(show[a - 1]) + 0.9 : 0;
    R.push({
      L,
      low: n % 2 === 1,
      from: n < 2 ? Math.max(free, show[a].t - 3.4) : Math.min(show[i - 1].t + (over(show[i - 1]) - show[i - 1].t) * 0.45, L.t - 0.5),
      lead: !n && show[a].t - free > 3
    });
  });
  R.forEach((r, i) => {
    const q = R[i + 2],
      next = R[i + 1],
      last = !next || next.L.t - over(r.L) > KTV_GAP;
    /* 后面没人接着用这一行了，就等这一阵都唱完再收 */
    r.to = q && q.low === r.low && q.L.t - over(next.L) <= KTV_GAP && !last ? q.from : (last ? over(r.L) : over(next.L)) + 0.7;
  });
  return R;
}
function ktv(t) {
  const W = cv.width,
    H = cv.height,
    z = (W > H ? H * 0.092 : W * 0.074) * S.size,
    mw = W * 0.88,
    id = ['KTV', W, H, z | 0, fontKey(), show.length, show[0].t, lastOf(show).t].join('|');
  let P = cache.get(id);
  if (!P) {
    P = ktvPlan();
    for (const q of P) q.c = rowBox(q.L, z, mw);
    P.h = Math.max(...P.map(q => q.c.h));
    cache.set(id, P);
  }
  const foot = H * ({ v: 0.74, p: 0.86, s: 0.88 }[shapeOf()] || 0.9),
    gap = z * 0.34,
    on = P.filter(q => t >= q.from - 0.2 && t < q.to),
    mid = foot - P.h - gap / 2;
  if (!on.length) return;
  withPos(on[0].L, W / 2, mid, { x: -mw / 2, y: -P.h - gap / 2, w: mw, h: P.h * 2 + gap }, () => {
    for (const { L, c, low, from, to, lead } of on) {
      const x = low ? W / 2 + mw / 2 - c.w / 2 : W / 2 - mw / 2 + c.w / 2,
        y = low ? foot - c.h / 2 : mid - gap / 2 - c.h / 2,
        hot = hotInk();
      g.save();
      g.globalAlpha *= clamp((t - from + 0.2) / 0.2) * clamp((to - t) / 0.18);
      rowText(L, c, x, y, mw, n => ({ p: sungOf(L, n, t), a: 1, a0: 1, c: hot, c0: '#ffffff', up: 0, tr: 0.94 }));
      if (lead && t < L.t)
        for (let k = 0; k < 3; k++) {
          /* 从右边起一秒灭一个，灭完开口 */
          const left_ = clamp((L.t - t - k) / 0.18);
          if (!left_) continue;
          g.fillStyle = '#000000b0';
          disc(x - c.w / 2 + z * (0.24 + k * 0.5), y - c.h / 2 - z * 0.34, z * 0.18 * left_);
          g.fillStyle = hot;
          disc(x - c.w / 2 + z * (0.24 + k * 0.5), y - c.h / 2 - z * 0.34, z * 0.15 * left_);
        }
      g.restore();
    }
  });
}
/* 写第 t 秒的歌词。还没开口、唱完以后不写，让画自己待着 */
function rows(t) {
  if (pen.hush || t < show[0].t - (S.mode === 'ktv' ? 3.6 : 0.3)) return;
  const bye = lastOf(GAPS);
  if (bye?.kind === 'out' && t > bye.a + 0.6) return;
  const H = cv.height,
    G = g.createLinearGradient(0, H * 0.5, 0, H);
  G.addColorStop(0, 'rgba(14,10,12,0)');
  G.addColorStop(1, 'rgba(14,10,12,.55)');
  g.fillStyle = G;
  g.fillRect(0, 0, cv.width, H);
  (S.mode === 'ktv' ? ktv : sub)(t);
}
