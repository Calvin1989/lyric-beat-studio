/* 剪贴拼贴里的字。一个中文字、一个英文词画成一小块剪纸，画好存着，之后只是贴上去 */
const scraps = poolOf(50);
/* 画好的一块 { c 画布, w 字有多宽, z 字号 }。how：cut 剪下来的字，带白边；stand 立起来的字，有厚度；ink 印在纸上的字 */
function bitOf(s, z, cjk, how, col) {
  z = Math.max(18, Math.round(z / 4) * 4);
  const K = skinNow(),
    key = [s, z, how, col, K.n, fontKey()].join('|');
  return make_(scraps, key, () => cutBit(s, z, cjk, how, col, K), b => areaOf(b.c) * (b.sh ? 2 : 1));
}
function cutBit(s, z, cjk, how, col, K) {
  const c = document.createElement('canvas'),
    f = font(z, cjk),
    A = [...s],
    pad = Math.ceil(z * (how === 'ink' ? 0.1 : 0.26)),
    sd = A.reduce((a, q) => (a * 31 + q.codePointAt(0)) % 9973, 7);
  g.save();
  g.font = f;
  const at = A.map((_, i) => {
      const l = g.measureText(A.slice(0, i).join('')).width,
        r = g.measureText(A.slice(0, i + 1).join('')).width;
      return (l + r) / 2;
    }),
    w = g.measureText(s).width;
  g.restore();
  c.width = Math.ceil(w + pad * 2);
  c.height = Math.ceil(z * 1.24 + pad * 2);
  const x = c.getContext('2d'),
    Y = c.height / 2,
    /* 每个字母歪一点，像一个个剪出来的 */
    each = (q, fn) =>
      A.forEach((ch, i) => {
        q.save();
        q.translate(pad + at[i], Y + (how === 'cut' && A.length > 1 ? (rnd(sd + i * 7) - 0.5) * z * 0.05 : 0));
        if (how === 'cut') q.rotate((rnd(sd + i * 3) - 0.5) * (A.length > 1 ? 0.07 : 0.05));
        q.font = f;
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        q.lineJoin = 'round';
        fn(q, ch, i);
        q.restore();
      });
  if (how === 'ink') {
    each(x, (q, ch) => {
      q.fillStyle = col;
      q.fillText(ch, 0, 0);
    });
  } else {
    const rim = how === 'stand' ? '' : isLight(col) ? '#2b2320' : K.rim,
      fat = cjk ? z * 0.035 : 0,
      face_ = document.createElement('canvas'),
      y = face_.getContext('2d');
    face_.width = c.width;
    face_.height = c.height;
    each(y, (q, ch) => {
      q.fillStyle = q.strokeStyle = col;
      if (fat) {
        q.lineWidth = fat;
        q.strokeText(ch, 0, 0);
      }
      q.fillText(ch, 0, 0);
    });
    y.globalCompositeOperation = 'source-atop';
    const G = y.createLinearGradient(0, pad, c.width * 0.3, c.height - pad);
    G.addColorStop(0, 'rgba(255,255,255,.2)');
    G.addColorStop(0.5, 'rgba(255,255,255,0)');
    G.addColorStop(1, 'rgba(20,10,0,.17)');
    y.fillStyle = G;
    y.fillRect(0, 0, c.width, c.height);
    y.globalAlpha = 0.9;
    y.translate(rnd(sd) * -300, rnd(sd + 1) * -300);
    y.fillStyle = paperGrain(y);
    y.fillRect(0, 0, c.width + 400, c.height + 400);
    if (how === 'stand') {
      /* 厚度：往右下叠出去，颜色是字色压暗的 */
      const d = Math.max(4, Math.round(z * 0.075)),
        e = document.createElement('canvas'),
        v = e.getContext('2d');
      e.width = c.width;
      e.height = c.height;
      v.drawImage(face_, 0, 0);
      v.globalCompositeOperation = 'source-in';
      v.fillStyle = darker(col, 0.56);
      v.fillRect(0, 0, e.width, e.height);
      /* 厚度外面再包一圈深边，落在多亮的地上都看得清 */
      const q = document.createElement('canvas'),
        r = q.getContext('2d');
      q.width = c.width;
      q.height = c.height;
      for (let i = d; i > 0; i--) r.drawImage(e, i * 0.55, i);
      r.drawImage(face_, 0, 0);
      const k = document.createElement('canvas'),
        o = k.getContext('2d');
      k.width = c.width;
      k.height = c.height;
      o.drawImage(q, 0, 0);
      o.globalCompositeOperation = 'source-in';
      o.fillStyle = '#2b2320';
      o.fillRect(0, 0, k.width, k.height);
      for (let i = 0; i < 16; i++) x.drawImage(k, Math.cos(i * 0.3927) * z * 0.035, Math.sin(i * 0.3927) * z * 0.035);
      x.drawImage(q, 0, 0);
    } else {
      x.shadowColor = 'rgba(20,12,8,.45)';
      x.shadowBlur = z * 0.045;
      x.shadowOffsetX = z * 0.018;
      x.shadowOffsetY = z * 0.035;
      const r = document.createElement('canvas'),
        v = r.getContext('2d');
      r.width = c.width;
      r.height = c.height;
      each(v, (q, ch, i) => {
        q.strokeStyle = q.fillStyle = rim;
        for (let k = 0; k < 4; k++) {
          q.lineWidth = fat + z * (0.1 + 0.07 * rnd(sd + i + k));
          q.strokeText(ch, (rnd(sd + k * 3 + i) - 0.5) * z * 0.03, (rnd(sd + k * 5 + i) - 0.5) * z * 0.03);
        }
      });
      x.drawImage(r, 0, 0);
      x.shadowColor = 'transparent';
      x.drawImage(face_, 0, 0);
    }
  }
  const b = { c, w, z };
  if (how === 'stand') {
    /* 倒在地上的影子，只要形状 */
    const q = (b.sh = document.createElement('canvas')).getContext('2d');
    b.sh.width = c.width;
    b.sh.height = c.height;
    q.filter = `blur(${z * 0.02}px)`;
    q.drawImage(c, 0, 0);
    q.filter = 'none';
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = '#140c08';
    q.fillRect(0, 0, c.width, c.height);
  }
  return b;
}
bus.on('fonts', () => scraps.clear());
/* 贴一块字：z 是要画多大，s 是出场时的大小 */
function putBit(b, z, x, y, r = 0, s = 1) {
  if (s <= 0 || !b) return;
  const k = (z / b.z) * s;
  g.save();
  g.translate(x, y);
  if (r) g.rotate(r);
  g.scale(k, k);
  g.drawImage(b.c, -b.c.width / 2, -b.c.height / 2);
  g.restore();
}
/* 把词分成一块块牌子：中文按词、英文一个词一块；太碎的并起来，最多 n 块。返回 [[词, …], …] */
function platesOf(W, n) {
  const P = [];
  for (const w of W) {
    if (P.length && (w.gl || !hasWord(w.w))) lastOf(P).push(w);
    else P.push([w]);
  }
  const len = p => p.reduce((a, w) => a + (isC(w.w) ? 2 : w.w.length + 1), 0);
  while (P.length > n) {
    let k = 0;
    for (let i = 1; i < P.length - 1; i++) if (len(P[i]) + len(P[i + 1]) < len(P[k]) + len(P[k + 1])) k = i;
    P.splice(k, 2, [...P[k], ...P[k + 1]]);
  }
  return P;
}
/* 一句分成几个词：中文按词，英文一个单词一个；唱得太快、来不及看清的，并到前一个里 */
function clumps(L) {
  const id = 'WG' + L.i,
    had = cache.get(id);
  if (had) return had;
  const P = platesOf(L.W, 99),
    R = [];
  P.forEach((p, i) => {
    const o = lastOf(R),
      gap = o && p[0].t - o[0].t,
      one = p.length === 1 && isC(p[0].w),
      /* “的、了、上”“一只、这样”，拆开了自己蹦出来没意思，和前一个词放一起；句尾落单的一个字也是 */
      tail = one && o?.length < 4 && '的了着过得地吗呢吧啊呀里上下中们么'.includes(p[0].w),
      pair = one && o?.length === 1 && ('一两几这那每不没'.includes(o[0].w) || (isC(o[0].w) && i === P.length - 1 && gap < 0.6));
    if (o && (gap < 0.2 || tail || pair)) o.push(...p);
    else R.push([...p]);
  });
  cache.set(id, R);
  return R;
}
/* 一张纸、一块牌子、一条缎带。都以 (0,0) 为中心，画在现在的坐标里 */
const castOn = u => {
  g.shadowColor = 'rgba(20,12,8,.42)';
  g.shadowBlur = u * 0.022;
  g.shadowOffsetX = u * 0.006;
  g.shadowOffsetY = u * 0.014;
};
const castOff = () => {
  g.shadowColor = 'transparent';
  g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0;
};
const grainIn = P => {
  g.save();
  g.clip(P);
  g.globalAlpha *= 0.75;
  g.fillStyle = paperGrain(g);
  g.fillRect(-2000, -2000, 4000, 4000);
  g.restore();
};
function plateShape(w, h, [bg, fg], u) {
  const n = h * 0.2,
    X = w / 2,
    Y = h / 2,
    path = e => {
      const P = new Path2D();
      P.moveTo(-X + n - e * 0.4, -Y - e);
      P.lineTo(X - n + e * 0.4, -Y - e);
      P.lineTo(X + e, -Y + n - e * 0.4);
      P.lineTo(X + e, Y - n + e * 0.4);
      P.lineTo(X - n + e * 0.4, Y + e);
      P.lineTo(-X + n - e * 0.4, Y + e);
      P.lineTo(-X - e, Y - n + e * 0.4);
      P.lineTo(-X - e, -Y + n - e * 0.4);
      P.closePath();
      return P;
    },
    P = path(u * 0.007);
  castOn(u);
  g.fillStyle = skinNow().rim;
  g.fill(P);
  castOff();
  g.fillStyle = bg;
  g.fill(path(0));
  g.strokeStyle = fg;
  g.lineWidth = Math.max(2, u * 0.0035);
  g.stroke(path(-h * 0.09));
  grainIn(P);
}
/* 写字的一张：空着是信纸，四边不太齐，有淡淡的横线；card 是纸牌，letter 是信封 */
function sheetShape(w, h, seed, u, kind) {
  if (SIGNS[kind]) return SIGNS[kind].draw(w, h, u, seed);
  if (kind) return (kind === 'card' ? cardShape : letterShape)(w, h, seed, u);
  const P = new Path2D(),
    K = skinNow(),
    n = 14,
    j = u * 0.006,
    X = w / 2,
    Y = h / 2,
    p = (x, y, k) => P.lineTo(x + (rnd(seed + k) - 0.5) * j, y + (rnd(seed + k + 50) - 0.5) * j);
  for (let i = 0; i <= n; i++) p(-X + (w * i) / n, -Y, i);
  for (let i = 1; i <= n; i++) p(X, -Y + (h * i) / n, i + 20);
  for (let i = 1; i <= n; i++) p(X - (w * i) / n, Y, i + 40);
  for (let i = 1; i < n; i++) p(-X, Y - (h * i) / n, i + 60);
  P.closePath();
  castOn(u * 1.3);
  g.fillStyle = K.paper;
  g.fill(P);
  castOff();
  g.save();
  g.clip(P);
  g.fillStyle = K.ink[0] + '22';
  for (let y = -Y + h * 0.16; y < Y - h * 0.08; y += h * 0.085) g.fillRect(-X + w * 0.07, y, w * 0.86, Math.max(1, u * 0.0016));
  g.fillStyle = K.ink[1] + '55';
  g.fillRect(-X + w * 0.07, -Y + h * 0.11, w * 0.86, Math.max(2, u * 0.0026));
  g.restore();
  grainIn(P);
}
function bandShape(w, h, u) {
  const K = skinNow(),
    X = w / 2,
    Y = h / 2,
    t = h * 0.72,
    dark = darker(K.band, 0.72);
  for (const s of [-1, 1]) {
    const P = new Path2D();
    P.moveTo(s * (X - h * 0.5), -Y + h * 0.24);
    P.lineTo(s * (X + t), -Y + h * 0.24);
    P.lineTo(s * (X + t * 0.55), h * 0.24);
    P.lineTo(s * (X + t), Y + h * 0.24);
    P.lineTo(s * (X - h * 0.5), Y + h * 0.24);
    P.closePath();
    castOn(u);
    g.fillStyle = dark;
    g.fill(P);
    castOff();
  }
  const P = new Path2D();
  P.rect(-X, -Y, w, h);
  castOn(u);
  g.fillStyle = K.band;
  g.fill(P);
  castOff();
  g.fillStyle = '#ffffff30';
  g.fillRect(-X, -Y + h * 0.07, w, h * 0.03);
  g.fillRect(-X, Y - h * 0.1, w, h * 0.03);
  grainIn(P);
}
/* 圆角的一块，带白边和影子 */
function slab(w, h, r, u, fill) {
  const K = skinNow(),
    e = u * 0.007,
    P = new Path2D(),
    Q = new Path2D();
  Q.roundRect(-w / 2 - e, -h / 2 - e, w + e * 2, h + e * 2, r + e);
  P.roundRect(-w / 2, -h / 2, w, h, r);
  castOn(u * 1.2);
  g.fillStyle = K.rim;
  g.fill(Q);
  castOff();
  g.fillStyle = fill;
  g.fill(P);
  return P;
}
/* 纸牌：两个角上有花色，中间留一块写字的框 */
function cardShape(w, h, seed, u) {
  const K = skinNow(),
    P = slab(w, h, u * 0.03, u, K.paper),
    m = Math.min(w, h) * 0.07,
    red = seed % 2,
    suit = red ? ['♥', '♦'][(seed >> 1) % 2] : ['♣', '♠'][(seed >> 1) % 2],
    col = red ? K.ink[1] : K.ink[0];
  g.strokeStyle = K.ink[1];
  g.lineWidth = Math.max(1.5, u * 0.0028);
  g.strokeRect(-w / 2 + m, -h / 2 + m, w - m * 2, h - m * 2);
  g.strokeStyle = K.ink[0];
  g.lineWidth = Math.max(1, u * 0.0014);
  g.strokeRect(-w / 2 + m * 1.3, -h / 2 + m * 1.3, w - m * 2.6, h - m * 2.6);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const d of [1, -1]) {
    g.save();
    g.scale(d, d);
    const x = -w / 2 + m * 2.5,
      y = -h / 2 + m * 2.7;
    g.fillStyle = K.paper;
    g.fillRect(-w / 2 + m * 0.7, -h / 2 + m * 0.7, m * 3.1, m * 3.4);
    g.fillStyle = col;
    g.font = `${m * 2.5}px 'Segoe UI Symbol','Noto Sans Symbols 2','Apple Symbols',sans-serif`;
    g.fillText(suit + '\uFE0E', x - m * 0.5, y - m * 0.3);
    g.restore();
  }
  /* 中间上下各一道花边 */
  g.fillStyle = K.ink[1];
  for (const d of [1, -1])
    for (let i = -4; i <= 4; i++) {
      const q = m * 0.17 * (1.6 - Math.abs(i) * 0.24);
      g.save();
      g.translate(i * m * 0.72, d * (h * 0.31));
      g.rotate(Math.PI / 4);
      g.fillRect(-q, -q, q * 2, q * 2);
      g.restore();
    }
  grainIn(P);
}
/* 信封：四边的斜纹、邮票和邮戳 */
function letterShape(w, h, seed, u) {
  const K = skinNow(),
    P = slab(w, h, u * 0.01, u, K.paper),
    e = Math.min(w, h) * 0.045;
  g.save();
  g.clip(P);
  const R = new Path2D();
  R.rect(-w / 2, -h / 2, w, h);
  R.rect(-w / 2 + e, -h / 2 + e, w - e * 2, h - e * 2);
  g.save();
  g.clip(R, 'evenodd');
  const n = Math.ceil((w + h) / (e * 1.5));
  for (let i = 0; i < n; i++) {
    g.fillStyle = [K.band, K.paper, K.cut[0][1], K.paper][i % 4];
    const x = -w / 2 - h / 2 + i * e * 1.5;
    g.beginPath();
    g.moveTo(x, h / 2);
    g.lineTo(x + e * 1.5, h / 2);
    g.lineTo(x + e * 1.5 + h, -h / 2);
    g.lineTo(x + h, -h / 2);
    g.fill();
  }
  g.restore();
  const s = Math.min(w, h) * 0.2,
    X = w / 2 - e * 1.6 - s * 0.5,
    Y = -h / 2 + e * 1.6 + s * 0.6;
  /* 邮票 */
  g.fillStyle = K.band;
  g.fillRect(X - s / 2, Y - s * 0.6, s, s * 1.2);
  g.strokeStyle = K.paper;
  g.lineWidth = s * 0.05;
  g.strokeRect(X - s * 0.4, Y - s * 0.5, s * 0.8, s);
  g.fillStyle = K.paper;
  g.beginPath();
  g.arc(X, Y - s * 0.08, s * 0.2, 0, 7);
  g.fill();
  g.fillRect(X - s * 0.26, Y + s * 0.22, s * 0.52, s * 0.08);
  /* 邮戳 */
  g.globalAlpha *= 0.55;
  g.strokeStyle = K.ink[0];
  g.lineWidth = Math.max(1, s * 0.03);
  for (const r of [0.42, 0.33]) {
    g.beginPath();
    g.arc(X - s * 0.72, Y + s * 0.16, s * r, 0, 7);
    g.stroke();
  }
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    for (let k = 0; k <= 16; k++) g.lineTo(X - s * 0.3 + (k / 16) * s * 0.9, Y + s * 0.16 + i * s * 0.13 + Math.sin(k * 0.8) * s * 0.035);
    g.stroke();
  }
  g.restore();
  grainIn(P);
}
