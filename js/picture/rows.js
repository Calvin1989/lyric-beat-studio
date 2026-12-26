/* 歌词的另外几种放法。平时一句一屏、花样很多；这里是像播放器那样多行滚动、KTV 那样两行交替，和放在画面底部的字幕。
   背景照常画，只是不让背景自己写歌词，最后由这里统一写上去 */
const MODES = { '': '一句一屏', roll: '多行滚动', left: '靠左滚动', ktv: 'KTV 双行', sub: '底部字幕' };
const rowsOn = () => !!S.mode;
const ROW_FONT = 1; /* 几种字体来回换会显得乱，所以整首歌用同一款 */
const ease = p => ((p = clamp(p)), p * p * (3 - 2 * p));
/* 这一句用什么颜色：自己定的，或者按谁唱的分色 */
const rowInk = L => inkOf(L) || (voice(L, '#ffffff') || ['#ffffff'])[0];
/* 一句话排成几行，字号固定，放不下就换行 */
function rowBox(L, z, mw, left) {
  z *= inkSize(L) / S.ink.s;
  return withInk(inkFor(L), () => boxIn(L, z, mw, left));
}
function boxIn(L, z, mw, left) {
  const id = ['ROW', L.i, L.pg || 0, z | 0, mw | 0, left ? 1 : 0, cv.width, fontKey(), S.trS].join('|');
  let c = cache.get(id);
  if (c) return c;
  /* 唱得响就变大是一句一屏的花样，这里字要一样大 */
  const f = fit(
      id + 'f',
      L.W.map(w => ({ ...w, v: 1 })),
      ROW_FONT,
      mw,
      1e6,
      1.2,
      z
    ),
    lo = new Map();
  if (left) for (const o of f.items) lo.set(o.y, Math.min(lo.get(o.y) ?? 1e9, o.x - o.q / 2));
  const tz = L.tr ? z * 0.5 * (S.trS || 1) : 0;
  c = {
    z: f.z,
    items: left ? f.items.map(o => ({ ...o, x: o.x - lo.get(o.y) - mw / 2 })) : f.items,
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
  G.addColorStop(0, swapColor.fn(a));
  G.addColorStop(1, `rgba(${rgbOf(swapColor.fn(b))},${k})`);
  return G;
}
/* 写一句。at(n) 返回第 n 个词唱到几成 p，唱过和没唱的颜色 c、c0，透明度 a、a0，译文的透明度 tr，up 有多突出，底框也按它来 */
const rowText = (L, ...a) => withInk(inkFor(L), () => textIn(L, ...a));
function textIn(L, c, x, y, mw, left, at) {
  const k = fk(ROW_FONT),
    y0 = y - c.h / 2 + c.lh / 2,
    put = rim =>
      c.items.forEach((o, i) => {
        const v = at(i),
          z = c.z * sizeOf(o.w),
          part = !rim && v.p > 0 && v.p < 1;
        g.save();
        g.globalAlpha *= part ? v.a : v.a0 + (v.a - v.a0) * v.p;
        /* 唱到的字轻轻抬起来一点 */
        g.translate(x + o.x, y0 + o.y - z * 0.05 * ease(v.p) * v.up);
        g.font = font(k, z, o.c);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (rim) edge(o.w.w, z * rim.w, rim.c);
        else {
          const own = o.w.em && o.w.em !== 'big' && '#ffd76a',
            [c1, c0] = [own || v.c, own || v.c0];
          face(o.w.w, part ? sweep(v.p, o.q, z, c1, c0, v.a0 / v.a) : v.p ? c1 : c0);
        }
        g.restore();
      }),
    rim = rimOf() || (['sub', 'ktv'].includes(S.mode) ? { c: '#000000d9', w: 0.13 } : null);
  if (plateOf(L)) {
    const w = Math.max(c.w, c.tz && trWidth(L, c.tz, mw)),
      x0 = left ? x - mw / 2 : x - w / 2;
    plate(L, x0, y - c.h / 2, x0 + w, y + c.h / 2, c.z, at(0).up);
  }
  if (rim) put(rim);
  put(null);
  if (!c.tz) return;
  let tz = c.tz;
  g.save();
  g.globalAlpha *= at(0).tr;
  g.font = trFont(tz);
  const w = g.measureText(L.tr).width;
  if (w > mw) g.font = trFont((tz *= mw / w));
  g.textAlign = left ? 'left' : 'center';
  g.textBaseline = 'middle';
  const X = left ? x - mw / 2 : x,
    Y = y0 + c.lh / 2 + c.tz * 0.85;
  if (rim) {
    g.lineJoin = 'round';
    g.lineWidth = tz * 0.16;
    g.strokeStyle = rim.c;
    g.strokeText(L.tr, X, Y);
  }
  g.fillStyle = trInk(L, '#ffffff');
  g.fillText(L.tr, X, Y);
  g.restore();
}
/* 第 n 个词唱到几成了 */
const sungOf = (L, n, t) => clamp((t - L.W[n].t) / holdOf(L, n));
/* 没有歌词的地方已经有跳动的图形了，滚动的歌词让一让 */
function rollShown(t) {
  if (!show.length) return 0;
  /* 不要片头、前奏也没有图形时，一开始就把歌词摆出来 */
  let a = S.card === 'off' && S.gap === 'off' ? 1 : clamp((t - show[0].t + 0.15) / 0.4);
  const G = GAPS.find(q => t >= q.a && t < q.b);
  if (G && G.kind !== 'intro' && S.gap !== 'off')
    a *= Math.max(clamp(1 - (t - G.a) / 0.4), G.kind === 'mid' ? clamp((t - G.b + 0.5) / 0.4) : 0);
  return a;
}
function roll(t) {
  const a = rollShown(t);
  if (a <= 0.01) return;
  const W = cv.width,
    H = cv.height,
    left = S.mode === 'left',
    scene_ = lineAt(t) || show[0],
    own = !mediaOf(scene_) && SCENES[scene_.st],
    rm = !pen.clear && own && own.room ? own.room() : { x: 0.5, y: W > H ? 0.48 : 0.43, mw: W > H ? 0.8 : 0.86, sp: 0.24 },
    k = S.ink.s,
    z = (W > H ? H * (rm.mw < 0.6 ? 0.068 : 0.088) : W * 0.084) * k,
    mw = W * rm.mw,
    x = W * rm.x,
    y0 = H * rm.y,
    gap = z * 0.62;
  if (!pen.clear && !keyed(scene_) && !(own && own.dark)) {
    g.fillStyle = `rgba(8,6,10,${0.6 * a})`;
    g.fillRect(0, 0, W, H);
  }
  /* 每一句中心在整张长卷上的位置，字没变就不用重算 */
  const id = ['ROLL', S.mode, W, H, k, rm.mw, S.trS, fontKey(), show.length].join('|');
  let R = cache.get(id);
  if (!R) {
    let y = 0;
    R = show.map(L => {
      const c = rowBox(L, z, mw, left),
        r = { c, y: y + c.h / 2 };
      y += c.h + gap;
      return r;
    });
    cache.set(id, R);
  }
  /* u(j)：滚到第 j 句滚了几成。快到这一句时提前动，开口时刚好到位 */
  const u = j => {
    if (j <= 0) return 1;
    if (j >= show.length) return 0;
    const L = show[j],
      lead = Math.min(0.38, Math.max(0.08, (L.t - lastOf(show[j - 1].W).t) * 0.6));
    return ease((t - L.t + lead) / (lead + 0.1));
  };
  let i = 0;
  while (i < show.length - 1 && show[i + 1].t <= t) i++;
  let at = R[Math.max(0, i - 1)].y;
  for (const j of [i, i + 1]) if (j > 0 && j < R.length) at += (R[j].y - R[j - 1].y) * u(j);
  const p0 = posOf(show[Math.max(0, i - 1)]),
    p1 = posOf(show[i]),
    f = u(i),
    p = { x: p0.x + (p1.x - p0.x) * f, y: p0.y + (p1.y - p0.y) * f, s: p0.s + (p1.s - p0.s) * f },
    cx = x + p.x * W,
    cy = y0 + p.y * H;
  const low = S.bar || S.spec === 'bars' || S.spec === 'wave' ? floorOf() : 0;
  g.save();
  g.globalAlpha *= a;
  g.translate(cx, cy);
  g.scale(p.s, p.s);
  for (let j = 0; j < R.length; j++) {
    const { c, y } = R[j],
      d = y - at,
      far_ = Math.abs(d * p.s);
    if (far_ - c.h > H * 0.62) continue;
    const L = show[j],
      on = u(j) * (1 - u(j + 1)),
      /* 靠近下面的进度条、频谱就淡掉，不叠在上面 */
      foot = cy + (d + c.h / 2) * p.s,
      dim = clamp(1 - (far_ - H * rm.sp) / (H * rm.sp)) * 0.36 * (low ? clamp((low - foot) / z + 0.4) : 1),
      s = 0.9 + 0.1 * on,
      col = rowInk(L),
      a1 = dim + (1 - dim) * on,
      a0 = j < i ? a1 : dim + (1 - dim) * on * 0.16;
    if (dim + on <= 0.01) continue;
    g.save();
    g.translate(left ? (-mw / 2) * (1 - s) : 0, d);
    g.scale(s, s);
    rowText(L, c, 0, 0, mw, left, n => ({ p: sungOf(L, n, t), a: a1, a0, c: col, c0: col, up: on, tr: dim + (0.85 - dim) * on }));
    g.restore();
  }
  g.restore();
  const c = R[i].c;
  pen.box = {
    i: show[i].i,
    x: cx + (left ? -mw / 2 : -c.w / 2) * p.s,
    y: cy - (c.h / 2) * p.s,
    w: c.w * p.s,
    h: c.h * p.s,
    cx,
    cy
  };
}
/* 底部字幕：一句一条，唱到的字变色 */
function sub(L0, t) {
  if (!L0) return;
  const L = pageAt(L0, t),
    W = cv.width,
    H = cv.height,
    r = shapeOf(),
    z = Math.min(W, H) * 0.062 * S.ink.s,
    mw = W * 0.86,
    c = rowBox(L, z, mw, false),
    /* 竖屏最下面是平台的按钮和文案，字幕放在它们上面 */
    foot = Math.min(H * ({ v: 0.77, p: 0.88, s: 0.9 }[r] || 0.92), floorOf()),
    y = foot - c.h / 2,
    own = rowInk(L0),
    hot = own === '#ffffff' ? '#ffd76a' : own,
    a = clamp((t - L.t + 0.02) / 0.1) * clamp((L.end - t) / 0.12);
  withPos(L0, W / 2, y, { x: -c.w / 2, y: -c.h / 2, w: c.w, h: c.h }, () => {
    g.globalAlpha *= a;
    rowText(L, c, W / 2, y, mw, false, n => ({ p: sungOf(L, n, t), a: 1, a0: 1, c: hot, c0: '#ffffff', up: 1, tr: 0.92 }));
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
/* 前奏里，第一句快要唱了：歌名让开，歌词先出来 */
const ktvSoon = t => S.mode === 'ktv' && t > show[0].t - 3.6;
function ktv(t) {
  if (!show.length) return;
  const W = cv.width,
    H = cv.height,
    r = shapeOf(),
    z = (W > H ? H * 0.092 : W * 0.074) * S.ink.s,
    mw = W * 0.88,
    id = ['KTV', W, H, S.ink.s, S.trS, fontKey(), show.length, show[0].t, lastOf(show).t].join('|');
  let P = cache.get(id);
  if (!P) {
    P = ktvPlan();
    for (const q of P) q.c = rowBox(q.L, z, mw, false);
    P.h = Math.max(...P.map(q => q.c.h));
    cache.set(id, P);
  }
  const foot = Math.min(H * ({ v: 0.74, p: 0.86, s: 0.88 }[r] || 0.9), floorOf()),
    gap = z * 0.34,
    on = P.filter(q => t >= q.from - 0.2 && t < q.to),
    mid = foot - P.h - gap / 2;
  if (!on.length) return;
  withPos(on[0].L, W / 2, mid, { x: -mw / 2, y: -P.h - gap / 2, w: mw, h: P.h * 2 + gap }, () => {
    for (const { L, c, low, from, to, lead } of on) {
      const x = low ? W / 2 + mw / 2 - c.w / 2 : W / 2 - mw / 2 + c.w / 2,
        y = low ? foot - c.h / 2 : mid - gap / 2 - c.h / 2,
        own = rowInk(L),
        hot = own === '#ffffff' ? '#4dbbff' : own;
      g.save();
      g.globalAlpha *= clamp((t - from + 0.2) / 0.2) * clamp((to - t) / 0.18);
      rowText(L, c, x, y, mw, false, n => ({ p: sungOf(L, n, t), a: 1, a0: 1, c: hot, c0: '#ffffff', up: 0, tr: 0.92 }));
      if (lead && t < L.t)
        for (let k = 0; k < 3; k++) {
          /* 从右边起一秒灭一个，灭完开口 */
          const left_ = clamp((L.t - t - k) / 0.18);
          if (!left_) continue;
          g.beginPath();
          g.arc(x - c.w / 2 + z * (0.24 + k * 0.5), y - c.h / 2 - z * 0.34, z * 0.15 * left_, 0, 7);
          g.lineWidth = z * 0.06;
          g.strokeStyle = '#000000b0';
          g.stroke();
          g.fillStyle = swapColor.fn(hot);
          g.fill();
        }
      g.restore();
    }
  });
}
function rows(L, t) {
  g.save();
  if (S.mode === 'sub') sub(L, t);
  else if (S.mode === 'ktv') ktv(t);
  else roll(t);
  g.restore();
}
