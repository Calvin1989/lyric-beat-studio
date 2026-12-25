/* 画一个词：用哪种动作出场（motions），长成什么样子（looks） */
/* 一个词拆成字母，记下每个字母的位置 */
function glyphs(s, k, c) {
  const id = 'G' + k + (c ? 1 : 0) + s + fontKey();
  let r = cache.get(id);
  if (!r) {
    g.font = font(k, 100, c);
    const A = [...s],
      w = g.measureText(s).width;
    r = A.map((ch, i) => {
      const a = g.measureText(A.slice(0, i).join('')).width,
        b = g.measureText(A.slice(0, i + 1).join('')).width;
      return { ch, x: (a + b - w) / 200, w: (b - a) / 100 };
    });
    cache.set(id, r);
  }
  return r;
}
/* 这个词此刻该拉长多少（占自己宽度的几成），不会拉出画面 */
function pull(o, t, X) {
  const w = o.w,
    K = VOICE[S.voice];
  if (!K || !w.hold || w.hold < 0.12) return 0;
  const a = t - w.t - 0.16,
    z = w.t + w.d - t;
  if (a <= 0 || z <= 0) return 0;
  const p = clamp(a / Math.max(0.2, w.d - 0.3)),
    s = K.pull * Math.min(1, w.hold / 1.1) * (1 - (1 - p) ** 1.6) * clamp(z / 0.14);
  return Math.max(0, Math.min(s, (cv.width * 0.97 - X - o.x) / o.q - 0.5));
}
/* o 是排好位置的一个词，z 字号，f 花样，col 颜色，n 第几个词 */
function word(o, k, z, t, X, Y, f, col, n = 0, d = 0.4, pre = 0) {
  k = fk(k);
  /* s 是排版时换过的写法，比如竖排去掉了标点 */
  const txt = o.s || o.w.w;
  const M = MOTIONS[f.mo] || MOTIONS.rise,
    fx = !M.write && o.w.fx,
    room = Math.max(0.1, d * 0.9),
    need = fx ? 0.45 : (M.len || 0) + (M.unit === 'letter' ? M.gap * (txt.length - 1) : 0),
    a = (t - o.w.t) * Math.min(4, Math.max(1, need / room)) + (o.w.snap && t >= o.w.t ? 3 : 0);
  /* 快歌里词短，动作就跟着加快 */ if (a < 0 && !M.ghost && !pre) return;
  const e = o.w.em,
    L = e && e !== 'big' ? null : LOOKS[f.lk] || LOOKS.plain,
    zz = z * (o.m || 1) * sizeOf(o.w),
    seed = n * 17 + txt.length * 3;
  g.save();
  g.translate(X + o.x, Y + o.y);
  if (o.r) g.rotate(o.r);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const G = glyphs(txt, k, o.c);
  g.font = font(k, zz, o.c); /* 量字宽会改动字号，所以先量再设 */
  /* 拖长音：字母往右拉开，到下一个词之前收回来 */
  const st = pull(o, t, X) * (M.ghost ? 0.4 : 1),
    gx = q => q.x * zz + (q.x * zz + o.q / 2) * st,
    gy = i => (st ? Math.sin(t * 13 - i * 0.8) * zz * 0.035 * Math.min(1, st * 4) : 0);
  const draw = (s, w, sd, c = col) => {
      if (pen.rim) rimWord(s, zz, w, L);
      else if (!L) emWord(s, zz, e, w);
      else L.paint(s, zz, c, w, { a: Math.max(0, a), n: sd });
    },
    whole = c => {
      g.save();
      if (L && (L.letter || (st && !L.word && G.length > 1)))
        G.forEach((q, i) => {
          g.save();
          g.translate(gx(q), gy(i));
          draw(q.ch, q.w * zz, seed + i * 5, c);
          g.restore();
        });
      else {
        if (st) {
          g.translate((o.q * st) / 2, 0);
          g.scale(1 + st, 1);
        }
        draw(txt, o.q, seed, c);
      }
      g.restore();
    };
  /* 还没唱到的字只画淡淡的底，不带描边和立体，免得半透明叠在一起发脏 */
  const dimWord = () => (pen.rim ? rimWord(txt, zz, o.q, L) : face(txt, col));
  if (a < 0) {
    g.globalAlpha *= pre || 0.2;
    dimWord();
    g.restore();
    return;
  }
  /* 正在一笔一笔写的字，先让它写完，不按词意动 */
  if (fx && senseMove(fx, a, t, zz, o, whole)) {
    g.restore();
    return;
  }
  const base = {
      a,
      d,
      z: zz,
      q: o.q,
      s: seed,
      k: n,
      t,
      W: cv.width,
      i: 0,
      n: 1,
      ch: '',
      txt,
      col,
      lk: L === LOOKS.brush ? 'brush' : ''
    },
    put = (m, fn) => {
      g.save();
      if (m.mask) {
        g.beginPath();
        g.rect(-zz * 3, -zz * 0.62, zz * 6, zz * 1.2);
        g.clip();
      }
      const py = (m.py || 0) * zz;
      g.translate(m.x || 0, (m.y || 0) + py);
      if (m.r) g.rotate(m.r);
      if (m.skew) g.transform(1, 0, m.skew, 1, 0, 0);
      if (m.sx != null) g.scale(m.sx, m.sy);
      else if (m.sy != null) g.scale(1, m.sy);
      g.translate(0, -py);
      if (m.al != null) g.globalAlpha *= m.al;
      fn();
      g.restore();
    };
  if (M.draw) M.draw(base, whole, dimWord);
  else if (M.unit === 'letter' && !(L && L.word) && L) {
    const gap = Math.min(M.gap, (d * 0.7) / Math.max(1, G.length));
    G.forEach((q, i) => {
      const b = a - i * gap;
      if (b < 0) return;
      const m = M.at({ ...base, a: b, i, n: G.length, s: seed + i * 5, ch: q.ch, last: i === G.length - 1 || a < (i + 1) * gap });
      g.save();
      g.translate(gx(q), gy(i));
      put(m, () => draw(m.ch || q.ch, q.w * zz, seed + i * 5));
      if (m.bar && !pen.rim) {
        g.fillStyle = col;
        g.fillRect(q.w * zz * 0.5 + zz * 0.05, -zz * 0.4, zz * 0.07, zz * 0.8);
      }
      g.restore();
    });
  } else put(M.at({ ...base, last: false }), whole);
  g.restore();
}
/* 按词意动：fall 就掉下来，spin 就转一圈。返回真表示已经画好了 */
function senseMove(f, a, t, z, o, paint) {
  const b = pen.beat,
    e = out(a / 0.45);
  if (f === 'drop') {
    const s = clamp(a / 0.42),
      h = s < 0.7 ? 1 - (s / 0.7) ** 2 : 0.12 * Math.sin(((s - 0.7) / 0.3) * Math.PI);
    g.translate(0, -h * z * 1.7);
  } else if (f === 'rise') g.translate(0, (1 - e) * z * 1.5 - Math.sin(a * 2.4) * z * 0.05);
  else if (f === 'shake') {
    const m = z * 0.05 * (0.35 + Math.exp(-a * 1.6));
    g.translate(Math.sin(t * 61) * m, Math.cos(t * 53) * m);
  } else if (f === 'dash') {
    const x = (1 - out(a / 0.32)) * -cv.width * 0.45;
    for (let i = 3; i; i--) {
      g.save();
      g.globalAlpha *= 0.13 * (1 - clamp(a / 0.6));
      g.translate(x - i * z * 0.28, 0);
      paint();
      g.restore();
    }
    g.translate(x, 0);
  } else if (f === 'spin') g.rotate((1 - out(a / 0.6)) * -Math.PI * 2);
  else if (f === 'grow') {
    const s = 1 + 0.2 * Math.sin(clamp(a / 0.5) * Math.PI) + 0.03 * b.p;
    g.scale(s, s);
  } else if (f === 'shrink') {
    const s = 1.5 - 0.5 * e;
    g.scale(s, s);
    g.globalAlpha *= 0.55 + 0.45 * e;
  } else if (f === 'fade') g.globalAlpha *= 1 - 0.5 * clamp((a - 0.6) / 1.2);
  else if (f === 'sway') g.rotate(Math.sin(t * 2.6) * 0.07);
  else if (f === 'split' && a > 0.12) {
    const q = out((a - 0.12) / 0.3),
      d = z * 0.06 * q;
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * d * 0.8, s * d);
      g.rotate(s * q * 0.035);
      g.beginPath();
      const w = o.q;
      if (s < 0) {
        g.moveTo(-w, -z);
        g.lineTo(w, -z);
        g.lineTo(w, -z * 0.12);
      } else {
        g.moveTo(-w, z);
        g.lineTo(w, z);
        g.lineTo(w, -z * 0.12);
      }
      for (let i = 5; i >= 0; i--) g.lineTo(-w * 0.6 + i * w * 0.24, (i % 2 ? 0.12 : -0.1) * z);
      g.lineTo(-w, 0.05 * z);
      g.closePath();
      g.clip();
      paint();
      g.restore();
    }
    return true;
  }
  paint();
  return true;
}
