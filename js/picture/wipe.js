/* 换场景的几种走法：从有洞的东西里钻进去（hole）、主角身上开一个口（iris）、撕开（tear）、拉开拉链（zip）、推开两扇门（door）。
   哪几站用哪种在 world.js 的 dealWipes 里定。C.from 是上一站的镜头，C.k 走了几成 */
const WIPE_WORDS = [
  [/[门窗]|走进|进来|打开|敞开|\b(door|doors|open|window|come in)\b/i, 'door'],
  [/[撕碎断信]|离开|分开|\b(tear|torn|break|broken|leave|apart|letter)\b/i, 'tear'],
  [/[衣藏]|口袋|秘密|嘴|\b(zip|pocket|secret|secrets|coat|hide)\b/i, 'zip'],
  [/里面|深处|心里|梦里|钻|\b(inside|into|dream|dreams|deep)\b/i, 'iris']
];
const mixOf = (a, b, k) => a + (b - a) * k;
/* 洞在上一站的哪儿：画上的位置和大小，按屏算 */
function holeOf(p) {
  const W = cv.width,
    H = cv.height,
    O = p.kind === 'line' && p.pics[0] && numbered(OPENS, p.pics[0]),
    q = O && planOf(p);
  if (!O || !q.H || q.gone) return null;
  const m = mainAt(p, q, W / 2);
  return { x: p.x + (m.x + O[0] * m.w - W / 2) / W, y: p.y + (m.y + O[1] * m.h - H / 2) / H, w: O[2] * m.w, h: O[3] * m.h, kind: O[4] };
}
const holePath = (kind, x, y, w, h) => {
  const P = new Path2D();
  if (kind === 'rect') P.roundRect(x - w, y - h, w * 2, h * 2, Math.min(w, h) * 0.06);
  else if (kind === 'arch') {
    P.moveTo(x - w, y + h);
    P.lineTo(x - w, y - h + w);
    P.ellipse(x, y - h + w, w, w, 0, Math.PI, 0);
    P.lineTo(x + w, y + h);
    P.closePath();
  } else if (kind === 'star') P.addPath(spikes(Math.max(w, h), 0.5, 5, 0), new DOMMatrix([Math.cos(-0.314), Math.sin(-0.314), -Math.sin(-0.314), Math.cos(-0.314), x, y]));
  else P.ellipse(x, y, w, h, 0, 0, 7);
  return P;
};
/* 先算好：上一站的镜头往哪儿推，主角领着走到哪儿。camAt 之后、画之前调一次 */
function aimWipe(C) {
  const W = cv.width,
    H = cv.height,
    p = world.st[C.i - 1],
    k = C.k,
    e = ease(k);
  if (C.wipe === 'hole') {
    const o = holeOf(p);
    if (o) {
      const f = C.from,
        q = ease(k / 0.8);
      C.from = { ...f, x: mixOf(f.x, o.x, q), y: mixOf(f.y, o.y, q), z: f.z * Math.exp(q * 1.15) };
      const z = C.from.z,
        big = 1 + 9 * ease((k - 0.2) / 0.8) ** 2;
      C.hole = { kind: o.kind, x: W / 2 + (o.x - C.from.x) * W * z, y: H / 2 + (o.y - C.from.y) * H * z, w: o.w * z * big, h: o.h * z * big, see: clamp(k * 5) };
      return;
    }
    C.wipe = 'iris';
  }
  if (C.wipe === 'iris') {
    /* 在主角身上开口：它先飞到正中 */
    const r = Math.hypot(W, H) * 0.56 * ease((k - 0.25) / 0.75) ** 1.6,
      O = world.hero && numbered(OPENS, world.hero);
    C.hole = { kind: O?.[4] === 'rect' ? 'rect' : O?.[4] === 'star' ? 'star' : 'round', x: W / 2, y: H / 2, w: r, h: r, see: 1 };
    C.lead = { x: W / 2, y: H / 2 };
  }
  if (C.wipe === 'tear') {
    C.side = world.st[C.i].seed % 2 ? 1 : -1;
    C.edge = W / 2 + C.side * W * (0.62 - 1.24 * e);
    C.lead = { x: C.edge, y: H * 0.42 };
  }
  if (C.wipe === 'zip') {
    C.edge = W * mixOf(-0.08, 1.12, ease(k / 0.85));
    C.lead = { x: C.edge, y: H / 2 };
  }
  if (C.wipe === 'door') C.lead = { x: W / 2, y: H * 0.5 };
}
/* view(镜头) 画出一边的画 */
function drawWipe(C, view) {
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    K = skinNow(),
    sheet = (n, c) => onSheet(n, () => view(c));
  if (C.wipe === 'door') {
    const from = sheet('from', C.from);
    pen.hits = [];
    pen.box = null;
    const next = sheet('next', C),
      a = ease(C.k) * 1.5,
      w = Math.max(0, Math.cos(a)) * (W / 2);
    /* 门后面稍微小一点、暗一点，走进去才到跟前 */
    g.drawImage(next, 0, 0);
    g.fillStyle = `rgba(10,6,4,${0.45 * (1 - ease(C.k))})`;
    g.fillRect(0, 0, W, H);
    for (const d of [0, 1]) {
      const x = d ? W - w : 0;
      g.drawImage(from, d ? W / 2 : 0, 0, W / 2, H, x, 0, w, H);
      const G = g.createLinearGradient(x, 0, x + w, 0);
      G.addColorStop(d ? 0 : 1, `rgba(10,6,4,${0.55 * Math.sin(a)})`);
      G.addColorStop(d ? 1 : 0, 'rgba(10,6,4,0)');
      g.fillStyle = G;
      g.fillRect(x, 0, w, H);
      /* 门边 */
      g.fillStyle = K.rim;
      g.fillRect(d ? x - u * 0.006 : x + w - u * 0.006, 0, u * 0.012, H);
      if (w > u * 0.12) {
        g.fillStyle = isDuo() ? K.ink[0] : '#b98a3c';
        g.beginPath();
        g.ellipse(d ? x + w * 0.07 : x + w * 0.93, H * 0.53, u * 0.018 * Math.cos(a), u * 0.018, 0, 0, 7);
        g.fill();
      }
    }
    return;
  }
  view(C.from);
  pen.hits = [];
  pen.box = null;
  const next = sheet('next', C);
  if (C.hole) {
    const { kind, x, y, w, h, see } = C.hole;
    if (w < 1) return;
    const P = holePath(kind, x, y, w, h);
    g.save();
    g.clip(P);
    g.globalAlpha = see;
    g.drawImage(next, 0, 0);
    g.restore();
    g.save();
    g.lineJoin = 'round';
    castOn(u);
    g.strokeStyle = K.rim;
    g.lineWidth = u * 0.016 * (C.wipe === 'hole' ? clamp(C.k * 3) : 1);
    if (g.lineWidth && C.k > 0.02) g.stroke(P);
    castOff();
    g.restore();
    return;
  }
  if (C.wipe === 'tear') {
    const d = C.side,
      N = 64,
      jag = (i, k) => C.edge + Math.sin(i * 0.33) * u * 0.018 + (rnd(i * 3 + k) - 0.5) * u * 0.022 + (i / N - 0.5) * u * 0.14 * d,
      /* 靠着边的那一侧起，绕回画面外 */
      path = (k, off) => {
        const P = new Path2D();
        for (let i = 0; i <= N; i++) P.lineTo(jag(i, k) + off * d, (i / N) * H);
        P.lineTo(d > 0 ? W * 2 : -W, H);
        P.lineTo(d > 0 ? W * 2 : -W, 0);
        P.closePath();
        return P;
      };
    g.save();
    castOn(u * 2);
    g.fillStyle = K.rim;
    g.fill(path(7, -u * 0.022));
    castOff();
    g.clip(path(0, 0));
    g.drawImage(next, 0, 0);
    g.restore();
    return;
  }
  /* 拉链：拉头左边已经开了，右边还咬着 */
  const X = C.edge,
    more = ease((C.k - 0.62) / 0.38) * H * 0.62,
    half = x => (x >= X ? 0 : Math.min(H * 0.8, ((X - x) / W) * H * 0.42 + more)),
    N = 60,
    P = new Path2D();
  for (let i = 0; i <= N; i++) P.lineTo((i / N) * W, H / 2 - half((i / N) * W));
  for (let i = N; i >= 0; i--) P.lineTo((i / N) * W, H / 2 + half((i / N) * W));
  P.closePath();
  g.save();
  g.clip(P);
  g.drawImage(next, 0, 0);
  g.restore();
  g.save();
  castOn(u);
  /* 两边的布条和一颗颗牙 */
  g.strokeStyle = K.rim;
  g.lineWidth = u * 0.02;
  for (const d of [-1, 1]) {
    g.beginPath();
    for (let i = 0; i <= N; i++) g.lineTo((i / N) * W, H / 2 + d * (half((i / N) * W) + u * 0.006));
    g.stroke();
  }
  castOff();
  const c = isDuo() ? K.ink[0] : '#a87f3a',
    gap = u * 0.021;
  for (let x = gap / 2, n = 0; x < W; x += gap, n++)
    for (const d of [-1, 1]) {
      const y = H / 2 + d * (half(x) + u * 0.004);
      g.fillStyle = n % 2 === (d > 0 ? 1 : 0) || x < X ? c : '#d9b873';
      g.fillRect(x - gap * 0.3, y - u * 0.008, gap * 0.6, u * 0.016);
    }
  /* 拉头 */
  g.translate(X, H / 2);
  castOn(u);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-u * 0.035, -u * 0.03);
  g.lineTo(u * 0.03, -u * 0.016);
  g.lineTo(u * 0.03, u * 0.016);
  g.lineTo(-u * 0.035, u * 0.03);
  g.fill();
  g.fillStyle = '#d9b873';
  g.fill(boxPath2(u * 0.012, -u * 0.011, u * 0.085, u * 0.022, u * 0.011));
  castOff();
  g.restore();
}
