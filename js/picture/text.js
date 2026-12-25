/* 把一句歌词画出来：排版（layouts）→ 每个词的动作（motions）→ 字的样子（looks） */
/* 这句第 n 个词唱多久：到下一个词为止，最多算 1.2 秒 */
const holdOf = (L, n) => clamp((L.W[n + 1] ? L.W[n + 1].t : L.end - 0.1) - L.W[n].t, 0.08, 1.2);
/* 画一整块排好的字 */
function words_(c, L, k, t, X, Y, f, colOf) {
  const D =
      LAYOUTS[f.ly] && LAYOUTS[f.ly].dyn && c.items[0] && (c.items[0].z_ || c.items[0].all || c.items[0].starts) ? LAYOUTS[f.ly].dyn : null,
    I = c.items,
    F_ = pen.mix;
  const own = inkOf(L);
  if (own) colOf = () => own;
  if (F_ && F_.back) F_.back(c, L, t, X, Y, colOf, c.z);
  const one = (o, i) => {
    const n = L.W.indexOf(o.w),
      v = D && D(o, t);
    if (v && (v.hide || v.al === 0)) return;
    g.save();
    let x = X,
      y = Y,
      pre = 0;
    if (v) {
      g.globalAlpha *= v.al ?? 1;
      x += v.x || 0;
      y += v.y || 0;
      if (v.s != null && v.s !== 1) {
        g.translate(x + o.x, y + o.y);
        g.scale(v.s, v.s);
        g.translate(-x - o.x, -y - o.y);
      }
      if (v.ghost) pre = 1;
    }
    if (F_ && F_.from && t >= o.w.t && !o.w.snap) y += (1 - out((t - o.w.t) / F_.ms)) * F_.from(y + o.y);
    word(o, k, c.z, t, x, y, f, colOf(i, n), n, holdOf(L, n), pre);
    g.restore();
  };
  /* 描边先整句画一遍垫在下面，字再盖上来，后一个字的边不会压到前一个字 */
  if (S.lines[L.i]) pen.rim = rimOf();
  if (pen.rim) I.forEach(one);
  pen.rim = null;
  I.forEach(one);
  if (F_ && F_.over) F_.over(c, L, t, X, Y, colOf, c.z);
}
/* 记下这句歌词摆在哪，给副歌的碎片用 */
function spotAt(L, c, x, y, k, col, ly) {
  const D = LAYOUTS[ly] && LAYOUTS[ly].dyn;
  const items = !D
    ? c.items
    : c.items.map(o => {
        const v = D(o, o.w.t + 0.31);
        return v ? { ...o, x: o.x + (v.x || 0), y: o.y + (v.y || 0), m: (o.m || 1) * (v.s || 1) } : o;
      });
  pen.spot = { items, z: c.z, x: 0, y: 0, k, col: inkOf(L) || col, ac: pen.accent[0], ink: inked, pos: { x: 0, y: 0, s: 1 } };
  const p = posOf(L);
  Object.assign(pen.spot, { x, y, pos: { x: p.x, y: p.y, s: p.s * sizeUp(L) } });
}
/* 太长的一句分成几屏，像翻页一样接着出。优先在停顿长、有标点的地方断开 */
const pageMemo = new WeakMap(),
  unitOf = w => (isC(w.w) ? w.w.length * 2 : w.w.length + 1);
function pagesOf(L) {
  const v = cv.width > cv.height,
    m = pageMemo.get(L);
  if (m && m.v === v) return m.P;
  const W = L.W,
    U = W.map(unitOf),
    lim = v ? 42 : 30,
    tot = U.reduce((a, b) => a + b, 0);
  let P = [L];
  if (tot > lim * 1.12) {
    const N = W.length,
      goal = tot / Math.ceil(tot / lim),
      C = Array(N + 1).fill(1e9),
      from = Array(N + 1).fill(0);
    C[0] = 0;
    for (let e = 1; e <= N; e++)
      for (let s = e - 1, u = 0; s >= 0; s--) {
        u += U[s];
        if (u > lim * 1.1 && s < e - 1) break;
        const stop_ =
            e < N
              ? Math.min(0.9, (W[e].t - W[e - 1].t) * 1.1) +
                (/[,，.。!！?？;；、]$/.test(W[e - 1].w) ? 0.5 : 0) +
                (W[e].br ? 1.5 : 0) -
                (W[e].gl ? 4 : 0)
              : 0,
          c = C[s] + ((u - goal) / goal) ** 2 * 2.2 - stop_ + 0.35;
        if (c < C[e]) {
          C[e] = c;
          from[e] = s;
        }
      }
    const B = [];
    for (let e = N; e > 0; e = from[e]) B.unshift([from[e], e]);
    if (B.length > 1)
      P = B.map(([a, z], i) => ({
        ...L,
        W: W.slice(a, z),
        t: W[a].t,
        end: i < B.length - 1 ? W[z].t : L.end,
        n: (L.n || 0) + i,
        pg: i,
        fin: L.fin && i === B.length - 1,
        m: L.m && (PUTS[L.m.put] || {}).wide ? L.m : L.m && L.m.wi >= a && L.m.wi < z ? { ...L.m, wi: L.m.wi - a } : null
      }));
  }
  pageMemo.set(L, { v, P });
  return P;
}
const pageAt = (L, t) => {
  const P = pagesOf(L);
  let k = 0;
  for (let i = 1; i < P.length; i++) if (P[i].t <= t) k = i;
  return P[k];
};
/* 译文有多宽，太长的会缩到 mw */
const trWidth = (L, z, mw) => {
  if (!L.tr) return 0;
  g.font = trFont(z);
  return Math.min(mw, g.measureText(L.tr).width);
};
const trSize = () => (cv.height > cv.width ? 50 : 46) * (S.trS || 1);
/* 歌词的底框。x0 到 x1、y0 到 y1 是字占的地方，z 字号，a 有多显。
   字单独画在一层上时，底框直接画到下面的画面上，不跟着字发光、映进水里 */
function plate(L, x0, y0, x1, y1, z, a = 1) {
  const p = plateOf(L);
  if (!p || a <= 0) return;
  const T = g.getTransform(),
    al = g.globalAlpha,
    m = Math.min(z * 0.32, 56),
    n = Math.min(z * 0.2, 34);
  onBase(() => {
    g.save();
    g.setTransform(T);
    g.globalAlpha = al * a * p.d;
    g.fillStyle = p.c;
    g.beginPath();
    g.roundRect(x0 - m, y0 - n, x1 - x0 + m * 2, y1 - y0 + n * 2, Math.min(z * 0.24, 30));
    g.fill();
    g.restore();
  });
}
/* 底框跟着这一句淡入淡出 */
const plateIn = (L, t) => clamp((t - L.t + 0.05) / 0.15) * clamp((L.end - t) / 0.13);
/* 摆放一句歌词。有小图标时把文字让开一块，图标放在对应的词上方，等唱到那个词再弹出来 */
function lyric(L, t, b, q) {
  weather(t, q.col, L);
  if (!L) {
    gapArt(t, b, q);
    return;
  }
  withInk(inkFor(L), () => lineArt(pageAt(L, t), t, b, q));
}
/* 有的背景先画字、再画海浪和花丛。图案要等它们画完再画，不然会被挡住 */
function afterFront(fn) {
  if (!pen.later) {
    fn();
    return;
  }
  const T = g.getTransform(),
    al = g.globalAlpha;
  pen.later.push(() => {
    g.save();
    g.setTransform(T);
    g.globalAlpha = al;
    fn();
    g.restore();
  });
}
function lineArt(L, t, b, q) {
  const f = fxOf(L, q.kind),
    up = sizeUp(L);
  q = {
    ...q,
    mh: q.mh * (1 + (pen.big - 1) * 0.9),
    /* 字放大时，一行能用的宽度就按比例收窄，放大后才不会出画面 */
    mw: Math.min(cv.width * 0.93, q.mw * (1 + (pen.big - 1) * 0.4)) / Math.max(1, up),
    max: (q.max || 300) * pen.big
  };
  pen.shade = q.shade || 0;
  pen.accent = q.ac || [q.em || q.ic.a, contrast(q.em || q.ic.a)];
  const duo = voice(L, q.col);
  if (duo) {
    q.col = duo[0];
    q.hi = duo[1];
    if (q.tc && !q.halo) q.tc = duo[0];
  }
  const W = cv.width,
    H = cv.height,
    M = motifOf(L, t, b, q.ic),
    /* 有的背景留好了放图案的地方 */
    fix = M && M.P === PUTS.pop && q.spot && q.spot[L.n % q.spot.length];
  let ih = M && M.P.room && !fix && f.ly !== 'column' ? Math.min(H * (W > H ? 0.23 : 0.13), q.mh * 0.42) * M.P.room : 0;
  const lay = () =>
      arrange(f.ly, (q.id ?? q.k) + '|' + L.i + '|' + (L.pg || 0) + '|' + (ih ? 1 : 0) + '|' + up, L.W, {
        k: q.k,
        mw: q.mw,
        mh: q.mh - ih,
        lh: q.lh || 1.02,
        max: q.max || 300
      }),
    tiny = c => Math.min(...c.items.map(o => c.z * (o.m || 1))) < Math.min(W, H) * 0.068;
  /* 字太小就换成最省地方的居中排法；还小就把上方的小图案让出来 */
  let c = lay();
  if (tiny(c) && f.ly !== 'block') {
    f.ly = 'block';
    c = lay();
  }
  if (ih && tiny(c)) {
    ih = 0;
    c = lay();
  }
  const y = q.y + ih / 2,
    live = LAYOUTS[f.ly].live && L.W.length > 1,
    /* 上面没让出地方的，就不画了 */
    icon_ = M && !fix && (ih || !M.P.room) ? when => M.paint(when, c, W / 2, y, q.mw, ih, live) : () => {};
  if (fix) afterFront(() => popIcon(L.m.id, ...fix, q.ic, t - L.m.t, t, b));
  else if (M && M.P.wide) afterFront(() => icon_('back'));
  spotAt(L, c, W / 2, y, q.k, q.col, live ? f.ly : '');
  const n = c.items.filter(o => o.w.t <= t).length - 1,
    ty = q.ty ?? Math.min(H - 46, y + c.h / 2 + 48 + 28 * ((S.trS || 1) - 1)),
    lo = live ? -q.mw / 2 : Math.min(...c.items.map(o => o.x - o.q / 2)),
    hi_ = live ? q.mw / 2 : Math.max(...c.items.map(o => o.x + o.q / 2)),
    top_ = -c.h / 2,
    bot = L.tr ? Math.max(c.h / 2, ty - y + 30) : c.h / 2;
  withPos(L, W / 2, y, { x: lo, y: top_, w: hi_ - lo, h: bot - top_ }, () => {
    const w = trWidth(L, trSize(), q.mw) / 2;
    plate(L, W / 2 + Math.min(lo, -w), y + top_, W / 2 + Math.max(hi_, w), y + bot, c.z, plateIn(L, t));
    if (M && !M.P.wide) icon_('back');
    g.save();
    const x = clamp((L.end - t) / 0.13);
    g.globalAlpha *= x;
    words_(c, L, q.k, t, W / 2, y, f, i => (q.hi && i === n && f.lk === 'plain' ? q.hi : q.col));
    g.restore();
    if (M) afterFront(() => icon_('front'));
    tr(L, ty, q.tc || q.col, q.mw, q.halo);
    /* 一段唱完，盖个章落款 */
    const z = lastOf(L.W).t;
    if (L.fin && (comboOf(f.id) || {}).seal && t > z) {
      const r = clamp(c.z * 0.3, H * 0.035, H * 0.075),
        up = f.ly === 'column' || f.ly === 'down';
      signSeal(
        clamp(up ? W / 2 + lo - r * 1.7 : W / 2 + hi_ + r * 1.6, r * 1.4, W - r * 1.4),
        clamp(y + c.h / 2 - r, r * 1.4, H - r * 1.4),
        r,
        t - z - Math.min(0.45, Math.max(0.1, (L.end - z) * 0.35))
      );
    }
  });
  pen.shade = 0;
}
/* 对唱分色：同一个人在亮底、暗底上用同一种色相，只换深浅，保证看得清 */
const vcache = new Map();
function shadeOf(c, L) {
  const k = c + L;
  let r = vcache.get(k);
  if (!r) {
    const q = toLab(hex(c)),
      a = Math.hypot(q[1], q[2]) || 1,
      m = Math.min(a, L > 0.6 ? 0.13 : 0.15) / a;
    r =
      '#' +
      toRgb([L, q[1] * m, q[2] * m])
        .map(v => v.toString(16).padStart(2, '0'))
        .join('');
    vcache.set(k, r);
    RAW.add(r);
  }
  return r;
}
function voice(L, col) {
  const x = S.lines[L.i],
    w = x && x.who != null && S.who[x.who];
  if (!w) return null;
  const light = toLab(hex(col))[0] > 0.6;
  return [shadeOf(w.c, light ? 0.84 : 0.44), shadeOf(w.c, light ? 0.95 : 0.3)];
}
/* 译文的颜色：单独定过的，这一句自己的字色，最后才是画面给的 */
const trInk = (L, col) => (S.trC && S.lines[L.i] ? S.trC + 'ff' : inkOf(L) || col);
function tr(L, y, col, mw, halo) {
  if (!L.tr) return;
  const rim = S.lines[L.i] && rimOf();
  col = trInk(L, col);
  let z = trSize();
  g.font = trFont(z);
  const w = g.measureText(L.tr).width;
  if (w > mw) {
    z *= mw / w;
    g.font = trFont(z);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (rim || halo) {
    g.lineJoin = 'round';
    g.lineWidth = rim ? z * rim.w * 1.2 : 14;
    g.strokeStyle = rim ? rim.c : halo;
    g.strokeText(L.tr, cv.width / 2, y);
  }
  g.fillStyle = col;
  g.fillText(L.tr, cv.width / 2, y);
}
