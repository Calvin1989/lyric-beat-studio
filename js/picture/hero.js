/* 贯穿整首歌的主角：同一张照片，从上一句飞到下一句。
   轮到它站中间，它就变大站过去；顶替字母时，它飞进那个空位；别的时候戴在、停在、挂在这一句的照片上 */
/* 站远了看整幅画、铺成画报时，每一站都画上它；平时画面上只有一个 */
const allHeroes = () => !!pen.flat || pen.at?.kind === 'end',
  isHero = p => !!world.hero && p?.id === world.hero.id;
/* 空着的角，[x, y] 是离画面正中多远。top 只要上面的，low 只要下面的 */
const nookOf = (s, q, part) => {
  const A = cornersOf(s, q?.B && q);
  return (part === 'top' ? A.find(c => c[1] < 0.5) : part === 'low' ? A.find(c => c[1] > 0.5) : null) || A[0];
};
/* 顶替字母的那个空位在哪儿 */
function letterSpot(s, q) {
  const W = cv.width,
    H = cv.height,
    o = posOf(s.L),
    mid = q.B[0];
  for (const [k, b] of q.B.entries()) {
    if (b.how !== 'spell') continue;
    const cut = s.L.tr && k === q.B.length - 1 ? 0.05 : 0;
    for (const r of spellRows(s, b, b.w * o.s * W, (b.h - cut) * o.s * H).R) {
      const l = r.L.find(l => l.pic);
      if (l) return { x: W / 2 + o.x * W + (mid.x + (b.x - mid.x) * o.s) * W + r.x + l.x, y: o.y * H + (mid.y + (b.y - cut / 2 - mid.y) * o.s) * H + r.y + l.y, h: l.h, r: 0, at: l.t, letter: 1 };
    }
  }
  return null;
}
/* 没别处去的时候待在哪儿：吊着的、飘着的在上面的角，站着的在下面的角 */
function idleSpot(s, q) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    p = world.hero,
    as = aspectOf(p),
    wide = wideNow();
  if (p.hold === 'hang') {
    /* 钥匙这样横长的，竖过来挂 */
    const c = nookOf(s, q, 'top'),
      up = as > 2,
      h = up ? (u * 0.3) / as : Math.min(u * 0.25, (u * 0.22) / as),
      x = W * (0.5 + c[0] * 1.03);
    return { x, y: cordAt((x - W / 2) / W) * H + u * 0.07 + (up ? h * as : h) / 2, h, r: up ? -Math.PI / 2 : 0, hang: 1 };
  }
  if (p.hold === 'stand') {
    const c = nookOf(s, q, 'low'),
      h = Math.min(u * (wide ? 0.3 : 0.28), (u * 0.3) / as);
    return { x: W * (0.5 + c[0] * 1.0), y: H * (q?.nowhere ? 0.9 : wide ? 0.95 : 0.87) - h / 2, h, r: 0, foot: !q?.nowhere && !floats(p.id) };
  }
  const c = nookOf(s, q, 'top'),
    h = Math.min(u * 0.22, (u * 0.26) / as);
  return { x: W * (0.5 + c[0]), y: H * (c[1] + (wide ? 0.05 : 0.03)), h, r: 0 };
}
/* 第 s 站它待在哪儿：x y 正中（以这一站画面的左上角算），h 多高，r 歪多少，at 要等到几秒才能过去，foot 踩着地 */
function heroSpot(s) {
  const p = world.hero,
    W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    as = aspectOf(p),
    wide = wideNow();
  if (s.kind === 'title') return S.ttl ? { x: W / 2, y: H * (wide ? 0.83 : 0.64), h: Math.min(u * (wide ? 0.27 : 0.5), (u * 0.5) / as), r: 0, hang: 0 } : { x: W / 2, y: H * 0.5, h: Math.min(u * 0.6, (u * 0.7) / as), r: 0 };
  if (s.kind === 'end') return { x: W * 0.86, y: H * 0.8, h: Math.min(u * 0.18, (u * 0.2) / as), r: 0 };
  if (s.kind === 'rest') {
    const wall = s.sc.pl === 'wall',
      h = Math.min(H * (wide ? 0.5 : 0.3), (W * (wide ? 0.36 : 0.62)) / as);
    return { x: W / 2, y: wall || floats(p.id) ? H * (wide ? 0.5 : 0.48) : H * (wide ? 0.95 : 0.84) - h / 2, h, r: 0, dance: 1, foot: !wall && !floats(p.id) };
  }
  const q = planOf(s),
    a = actOf(s),
    main = s.pics[0];
  if (a?.kind === 'swap' && isHero(a.p)) {
    const l = q.B && letterSpot(s, q);
    if (l) return l;
  }
  if (!main || !q.H || q.gone) return idleSpot(s, q);
  const m = mainAt(s, q, W / 2);
  if (isHero(main)) return { x: m.x, y: m.y, h: m.h, r: 0, main: 1, foot: !q.nowhere && !floats(p.id), at: main.w < 1e9 ? main.w : undefined };
  const known = numbered(HEADS, main),
    [ex, ey, gw, hx, hy] = skullOf(main),
    X = v => m.x + (v - 0.5) * m.w,
    Y = v => m.y + (v - 0.5) * m.h,
    /* 字就在它头顶上的，别往上再添东西。字很少占满整块，竖屏更宽裕 */
    room = u * (wide ? 0.08 : 0.2),
    low = Math.max(0, ...(q.B || []).filter(b => b.y < 0.5 && Math.abs(0.5 + b.x - X(hx) / W) < b.w / 2).map(b => b.y + b.h / 2)) * H;
  if (p.hold === 'wear') {
    const w = clamp(gw * m.w * 1.08, u * 0.08, u * 0.66);
    return { x: X(ex), y: Y(ey), h: w / as, r: 0, on: main };
  }
  if (p.hold === 'hat' && (known || p.id !== 'headphones')) {
    const phones = p.id === 'headphones',
      w = clamp((known ? gw * (phones ? 1.9 : 1.55) : 0.5) * m.w, u * 0.1, u * 0.42);
    /* 上面的字离得近，就戴小一号的 */
    for (const k of [1, 0.8, 0.62]) {
      const h = (w * k) / as,
        y = phones ? Y(hy) + h * 0.32 : Y(hy) - h * 0.32;
      if (phones || y - h / 2 > low - room) return { x: X(hx), y, h, r: known ? 0 : 0.05, on: main };
    }
  }
  if (p.hold === 'land') {
    const h = Math.min(u * 0.2, (u * 0.22) / as),
      y = Y(hy) - h * 0.33;
    if (y - h / 2 > low - room) return { x: X(hx), y, h, r: 0, on: main };
  }
  return idleSpot(s, q);
}
/* 画面上的位置：C 是镜头 */
const heroOn = (o, s, C) => ({ ...o, x: cv.width / 2 + ((s.x - C.x) * cv.width + o.x - cv.width / 2) * C.z, y: cv.height / 2 + ((s.y - C.y) * cv.height + o.y - cv.height / 2) * C.z, h: o.h * C.z });
/* 从 a 飞到 b，k 走了几成：走一道弧，路上歪一歪 */
const flyTo = (a, b, k) => {
  const e = ease(k),
    arc = Math.sin(Math.PI * e);
  return {
    ...(k < 0.5 ? a : b),
    x: a.x + (b.x - a.x) * e,
    y: a.y + (b.y - a.y) * e - arc * Math.min(cv.height * 0.12, Math.hypot(b.x - a.x, b.y - a.y) * 0.25),
    h: Math.exp(Math.log(a.h) + (Math.log(b.h) - Math.log(a.h)) * e),
    r: a.r + (b.r - a.r) * e + arc * 0.34 * Math.sign(b.x - a.x || 1),
    air: arc
  };
};
function heroAt(t, C) {
  const A = world.st,
    s = A[C.i],
    p = A[C.i - 1],
    b = heroOn(heroSpot(s), s, C),
    /* 它要等的那个词还没唱到，先在旁边候着 */
    late = b.at != null && b.at - 0.4 > s.t - s.lead,
    wait = late ? heroOn(idleSpot(s, s.kind === 'line' ? planOf(s) : null), s, C) : b,
    t0 = s.t - s.lead,
    t1 = Math.max(t0 + 0.45, Math.min(s.t + s.tail * 0.7, t0 + 1));
  if (b.at != null && t >= b.at - 0.38) {
    const k = clamp((t - b.at + 0.38) / 0.42);
    return { ...flyTo(late ? wait : p ? heroOn(heroSpot(p), p, C.from || C) : b, b, k), here: k >= 1 && b };
  }
  if (!p || t >= t1) return { ...wait, here: wait };
  const a = heroOn(heroSpot(p), p, C.from || C),
    k = (t - t0) / (t1 - t0);
  /* 钻、拉、撕的时候，由它领着：先到边上，再跟着边走，最后去自己的位置 */
  if (C.from && C.lead) {
    const o = { ...a, ...C.lead, h: Math.min(cv.height * 0.3, Math.max(a.h, cv.height * 0.16)), r: 0, hang: 0, foot: false };
    return k < 0.35 ? flyTo(a, o, k / 0.35) : flyTo(o, wait, (k - 0.35) / 0.65);
  }
  return flyTo(a, wait, k);
}
/* 吊着它的那截线，从上面那根线上垂下来 */
function drawString(x0, y0, x1, y1) {
  const u = Math.min(cv.width, cv.height);
  g.save();
  g.lineCap = 'round';
  for (const [c, w] of [
    [skinNow().rim, 0.0075],
    [isDuo() ? skinNow().ink[0] : '#8a6536', 0.004]
  ]) {
    g.strokeStyle = c;
    g.lineWidth = u * w;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }
  g.restore();
}
function putHero(o, t, hit) {
  const p = world.hero,
    u = Math.min(cv.width, cv.height),
    sway = o.hang && !o.air ? Math.sin(t * 2.1) * 0.13 : 0,
    long = o.r ? o.h * aspectOf(p) : o.h,
    top = o.hang ? o.y - long / 2 - u * 0.07 : 0,
    hop = o.dance ? Math.abs(Math.sin(pen.beat.x * Math.PI)) * u * 0.05 : o.foot && !o.air ? pen.beat.p * u * 0.008 : !o.on && !o.hang ? Math.sin(t * 1.7) * u * 0.008 : 0,
    x = o.x + Math.sin(sway) * (o.y - top),
    y = o.hang && !o.air ? top + Math.cos(sway) * (o.y - top) : o.y - hop;
  if (o.hang && !o.air) drawString(o.x, top, x - Math.sin(sway) * long * 0.45, y - Math.cos(sway) * long * 0.46);
  if (o.foot && !o.air) {
    const w = o.h * aspectOf(p) * 0.5;
    g.save();
    g.translate(o.x, o.y + o.h / 2);
    g.scale(1, 0.13);
    const G = g.createRadialGradient(0, 0, 0, 0, 0, w);
    G.addColorStop(0, 'rgba(18,12,10,.45)');
    G.addColorStop(1, 'rgba(18,12,10,0)');
    g.fillStyle = G;
    disc(0, 0, w);
    g.restore();
  }
  const z = putPic(p, x, y, 1e9, o.h, { r: o.r - sway + (o.dance ? Math.sin(pen.beat.x * Math.PI) * 0.1 : 0), seed: 5, t, sung: o.main && o.at != null ? t - o.at : 9 });
  if (z && hit != null) noteHit(hit, o.main ? 0 : 'hero', x, y, z.w, z.h);
}
/* 平时：画面上只有一个它。这时画笔不带镜头的放大 */
function drawHero(t, C) {
  if (!world.hero || pen.bare) return;
  const s = world.st[C.i];
  if (!s || (s.kind === 'end' && world.kind === 'road')) return;
  const o = heroAt(t, C);
  /* 已经当上字母了，由写字的那边画 */
  if (o.letter && o.here) return;
  putHero(o, t, s.L?.i);
}
/* 整幅铺开：每一站都有它，钉在自己的位置上 */
function stillHero(s, X, t) {
  if (!world.hero || pen.bare || !['line', 'rest', 'title'].includes(s.kind) || (pen.mode === 'none' && s.kind === 'title')) return;
  const o = heroSpot(s);
  /* 待在角上的就不画了，相邻两句的会挨在一起 */
  if (!o.letter && !o.main && (o.on || s.kind !== 'line')) putHero({ ...o, x: o.x + X - cv.width / 2, dance: 0 }, t);
}
