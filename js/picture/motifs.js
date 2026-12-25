/* 小图案怎么画、怎么出现。图案的形状在 lib/pictures.js，哪个词配哪个图案在 meaning.js。
   图案可以是三种：自带的（PICTURES 里的名字）、一个 emoji、自己的图片（MEDIA 里的编号） */
const PICS = { '': '跟配色', color: '彩色', sticker: '贴纸', line: '线稿', print: '套色' };
const ownPic = id => /^m\w{5,}$/.test(id) && !Object.hasOwn(PICTURES, id),
  isEmoji = s => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(s) && s.length <= 16;
/* 自带图案的一片片：颜色、形状、有多长（线稿一笔笔画出来要用） */
const shapeMemo = new Map();
function shapesOf(id) {
  let A = shapeMemo.get(id);
  if (!A) {
    A = PICTURES[id][2].map(([c, d, e]) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      return { c, p: new Path2D(d), rule: e ? 'evenodd' : 'nonzero', len: p.getTotalLength(), L: toLab(hex(c))[0] };
    });
    shapeMemo.set(id, A);
  }
  return A;
}
const mixed = (a, b, k) => `rgb(${rgbOf(a).map((v, i) => Math.round(v + (rgbOf(b)[i] - v) * k))})`;
/* 五种画法。q 是空画布，n 边长，col 是这个背景给的三种颜色：a 主色 b 亮色 c 深色，p 画到几成（只有线稿用） */
const STYLE = {
  /* 最大的一片用主色，比它亮的往亮色靠，比它暗的往深色靠 */
  ''(q, id, n, col) {
    const A = shapesOf(id),
      L0 = A[0].L,
      /* 只有两种颜色的背景，深的地方用底色挖空 */
      deep = col.c === col.a ? col.b : col.c;
    fillShapes(q, id, n, s =>
      s.L > L0 ? mixed(col.a, col.b, Math.min(0.85, (s.L - L0) * 3)) : mixed(col.a, deep, Math.min(1, (L0 - s.L) * 2.4))
    );
  },
  color: drawPlain,
  sticker(q, id, n) {
    const c = blankPic(n),
      x = c.getContext('2d'),
      r = n * 0.035;
    drawPlain(x, id, n);
    const w = blankPic(n),
      y = w.getContext('2d');
    for (let i = 0; i < 24; i++) y.drawImage(c, Math.cos(i * 0.2618) * r, Math.sin(i * 0.2618) * r);
    y.globalCompositeOperation = 'source-in';
    y.fillStyle = '#ffffff';
    y.fillRect(0, 0, n, n);
    q.shadowColor = 'rgba(0,0,0,0.35)';
    q.shadowBlur = n * 0.03;
    q.shadowOffsetY = n * 0.012;
    q.drawImage(w, 0, 0);
    q.shadowColor = 'transparent';
    q.drawImage(c, 0, 0);
  },
  line: (q, id, n, col, p) => lineShapes(q, id, n, col.a, 1.15, p),
  /* 颜色和线条故意没对齐，像老式印刷 */
  print(q, id, n, col) {
    const c = blankPic(n),
      x = c.getContext('2d'),
      L = v => toLab(rgbOf(v))[0],
      far = v => Math.abs(L(v) - L(col.a));
    fillShapes(x, id, n, () => col.a);
    q.drawImage(c, n * 0.04, n * 0.035);
    x.globalCompositeOperation = 'copy';
    x.fillStyle = 'transparent';
    x.fillRect(0, 0, n, n);
    x.globalCompositeOperation = 'source-over';
    lineShapes(x, id, n, far(col.b) > far(col.c) ? col.b : col.c, 0.75, 1);
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.drawImage(c, 0, 0);
  }
};
function blankPic(n) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return c;
}
/* 图案本来是 32 格，四边各留两格，描边和阴影才不会被切掉 */
const toGrid = (q, n) => q.setTransform(n / 36, 0, 0, n / 36, n / 18, n / 18);
function fillShapes(q, id, n, colOf) {
  toGrid(q, n);
  for (const s of shapesOf(id)) {
    q.fillStyle = colOf(s);
    q.fill(s.p, s.rule);
  }
  q.setTransform(1, 0, 0, 1, 0, 0);
}
/* 一片片描边：每描一片，先把它盖住的线擦掉，剩下的就是干净的线稿 */
function lineShapes(q, id, n, col, w, p) {
  toGrid(q, n);
  q.lineJoin = q.lineCap = 'round';
  q.lineWidth = w;
  q.strokeStyle = col;
  for (const s of shapesOf(id)) {
    q.globalCompositeOperation = 'destination-out';
    q.fill(s.p, s.rule);
    q.globalCompositeOperation = 'source-over';
    if (p < 1) q.setLineDash([s.len * p, s.len + 1]);
    q.stroke(s.p);
  }
  q.setLineDash([]);
  q.setTransform(1, 0, 0, 1, 0, 0);
}
/* 原来的颜色。emoji 用电脑自带的字体画，自己的图片照原样放 */
function drawPlain(q, id, n) {
  if (Object.hasOwn(PICTURES, id)) {
    fillShapes(q, id, n, s => s.c);
    return;
  }
  if (!ownPic(id)) {
    q.font = `${n * 0.76}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    q.fillStyle = '#000000';
    q.fillText(id, n / 2, n * 0.54);
    return;
  }
  const m = MEDIA[id];
  if (!m) return;
  const k = (n * 0.88) / Math.max(m.w, m.h);
  q.imageSmoothingQuality = 'high';
  q.drawImage(pic(m), (n - m.w * k) / 2, (n - m.h * k) / 2, m.w * k, m.h * k);
}
/* 画好的图案留着反复贴，不用每一帧重画。emoji 和自己的图片只有原样、贴纸两种画法 */
const stamps = new Map();
function stampOf(id, col, n = 288, p = 1, style = S.pics) {
  const own = !Object.hasOwn(PICTURES, id),
    st = own && style !== 'sticker' ? 'color' : style,
    C = Object.fromEntries(Object.entries(col).map(([k, v]) => [k, swapColor.fn(v)]));
  p = st === 'line' ? Math.ceil(p * 14) / 14 : 1;
  const key = [id, st, n, p, own && !!MEDIA[id], ...(own || st === 'color' || st === 'sticker' ? [] : [C.a, C.b, C.c])].join('|');
  let c = stamps.get(key);
  if (c) return c;
  c = blankPic(n);
  STYLE[st](c.getContext('2d'), id, n, C, p);
  if (stamps.size > 90) stamps.delete(stamps.keys().next().value);
  stamps.set(key, c);
  return c;
}
/* 贴一个图案：x y 中心，r 半径，rot 转多少，sx sy 压扁多少 */
function icon(id, x, y, r, col, { rot = 0, sx = 1, sy = 1, p, n } = {}) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(sx, sy);
  g.drawImage(stampOf(id, col, n, p), -r * 1.125, -r * 1.125, r * 2.25, r * 2.25);
  g.restore();
}
/* 每种图案自己的小动作，没写的就轻轻晃 */
const ACT = {
  beat: 'heart lips shy strong bomb battery',
  shake: 'crack phone bolt bell angry message ghost',
  tick: 'clock hourglass metro',
  flick: 'fire bulb candle firework spark lantern',
  spin: 'sun star coin wheel disc flake compass globe planet',
  swing: 'dress umbrella tree wave guitar note balloon kite flag scarf mask chain ticket feather',
  blink: 'eye glasses',
  wave: 'hand',
  hop: 'shoe foot ball rabbit dog cat bear baby drum dice robot laugh party',
  grow: 'flower rose sunflower bouquet clover sprout cactus mountain'
};
const actOf = id => Object.keys(ACT).find(k => ACT[k].split(' ').includes(id));
/* 弹出来一个。a 出现了多久，seed 让同时出现的几个动得不一样 */
function popIcon(id, x, y, r, col, a, t, b, seed = 0) {
  if (a < 0) return;
  const k = actOf(id),
    line = S.pics === 'line' && Object.hasOwn(PICTURES, id);
  let s = line ? 0.92 + 0.08 * out(a / 0.5) : back(a / 0.3),
    rot = Math.sin(t * 1.7 + seed) * 0.06,
    sy = 1;
  if (k === 'beat') s *= 1 + 0.16 * b.p;
  else if (k === 'shake') rot += Math.sin(t * 46) * 0.13 * b.p;
  else if (k === 'spin') rot = t * 0.5 + seed;
  else if (k === 'swing') rot = Math.sin(b.x * Math.PI + seed) * 0.16;
  else if (k === 'wave') rot = Math.sin(t * 9) * 0.22;
  else if (k === 'tick') rot = (b.i % 2 ? 1 : -1) * 0.09 * (1 - b.p);
  else if (k === 'flick') s *= 1 + 0.05 * Math.sin(t * 19 + seed) + 0.06 * b.p;
  else if (k === 'hop') y -= r * 0.3 * b.p;
  else if (k === 'blink') sy = b.p > 0.82 ? 0.15 : 1;
  else if (k === 'grow') {
    s *= 0.75 + 0.25 * out(a / 1.2);
    rot += (1 - out(a / 1.2)) * -0.8;
  }
  icon(id, x, y, r * Math.max(0.01, s), col, { rot, sy, p: clamp(a / 0.7) });
}
/* 怎么出现。room 是要在字上方让出多高（1 是一个大图案的高度），back 画在字后面，front 画在字前面。
   wide 的铺在整个画面上，不跟着字的位置走。
   p：id 图案，a 出现了多久，t 几秒，b 拍子，col 颜色，left 还剩多久，u 画面短边，W H 画面，X Y 字块中心，w h 字块大小，
   ih 让出来的高度，at 对着的那个词，items 排好的词，seed */
const PUTS = {
  pop: {
    n: '弹在字上方',
    room: 1,
    front(p) {
      const R = p.ih * 0.44;
      popIcon(p.id, clamp(p.X + p.at.x, p.X - p.mw / 2 + R, p.X + p.mw / 2 - R), p.Y - p.h / 2 - R - p.ih * 0.04, R, p.col, p.a, p.t, p.b);
    }
  },
  hop: {
    n: '跟着唱到的字跳',
    room: 0.72,
    front(p) {
      /* 快到下一个词时起跳，落下来正好踩在它开口的那一刻 */
      const I = p.items,
        i = Math.max(0, I.filter(o => o.w.t <= p.t).length - 1),
        o = I[i],
        q = I[i + 1],
        d = q ? Math.min(0.34, (q.w.t - o.w.t) * 0.8) : 1,
        k = q ? clamp((p.t - q.w.t + d) / d) : 0,
        R = p.ih * 0.42,
        rest = q ? 0 : Math.abs(Math.sin(p.b.x * Math.PI)) * 0.4;
      icon(
        p.id,
        p.X + o.x + (q ? (q.x - o.x) * k : 0),
        p.Y - p.h / 2 - R * 1.1 - R * (1.5 * 4 * k * (1 - k) * 0.6 + rest),
        R * back(clamp((p.t - I[0].w.t) / 0.3)),
        p.col,
        {
          rot: (k - 0.5) * 4 * k * (1 - k) * 0.5
        }
      );
    }
  },
  row: {
    n: '排成一排跳',
    room: 0.8,
    front(p) {
      const R = p.ih * 0.34,
        n = clamp(Math.round(Math.min(p.w, p.mw) / (R * 3.2)), 3, 7);
      for (let i = 0; i < n; i++)
        popIcon(
          p.id,
          p.X + (i - (n - 1) / 2) * R * 2.9,
          p.Y - p.h / 2 - R * 1.25 - ((p.b.i + i) % 2 ? 0 : R * 0.4 * p.b.p),
          R,
          p.col,
          p.a - i * 0.07,
          p.t,
          p.b,
          i
        );
    }
  },
  sides: {
    /* 一行太长、两边放不下时，放到左下和右下 */
    n: '两边各一个',
    front(p) {
      const R = Math.min(p.u * 0.085, Math.max(p.h * 0.32, p.u * 0.05)),
        beside = p.w / 2 + R * 2.4 < p.W * 0.485;
      for (const s of [-1, 1])
        popIcon(
          p.id,
          p.X + s * (beside ? p.w / 2 + R * 1.35 : Math.min(p.w / 2, p.W * 0.47) - R),
          p.Y + (beside ? 0 : p.h / 2 + R * 1.05),
          R,
          p.col,
          p.a - (s > 0 ? 0.12 : 0),
          p.t,
          p.b,
          s
        );
    }
  },
  burst: {
    n: '从词里蹦出来',
    back(p) {
      const n = 13;
      for (let i = 0; i < n; i++) {
        const q = p.seed + i * 7.3,
          a = p.a - i * 0.012,
          g_ = -Math.PI / 2 + (i / (n - 1) - 0.5) * 4.4,
          v = p.u * (0.55 + 0.45 * rnd(q)),
          life = 1.5 + 0.5 * rnd(q + 2);
        if (a <= 0 || a > life) continue;
        const e = (1 - Math.exp(-2.6 * a)) / 2.6;
        g.save();
        g.globalAlpha *= clamp((life - a) / 0.4);
        icon(
          p.id,
          p.X + p.at.x + Math.cos(g_) * v * e * 1.6,
          p.Y + p.at.y + Math.sin(g_) * v * e * 1.5 + p.u * 0.24 * a * a,
          p.u * (0.03 + 0.026 * rnd(q + 4)) * back(clamp(a / 0.25)),
          p.col,
          { rot: (rnd(q + 6) - 0.5) * (1 + a * 5) }
        );
        g.restore();
      }
    }
  },
  orbit: {
    n: '绕着字转',
    back: p => ringOf(p, -1),
    front: p => ringOf(p, 1)
  },
  back: {
    n: '垫在字后面',
    back(p) {
      const R = clamp(p.h * 0.8, p.u * 0.26, p.u * 0.42);
      g.save();
      g.globalAlpha *= (S.pics === 'line' ? 0.55 : 0.34) * clamp(p.a / 0.4);
      icon(p.id, p.X, p.Y - p.h * 0.04, R * (0.9 + 0.1 * out(p.a / 0.6) + 0.02 * p.b.p), p.col, {
        rot: Math.sin(p.t * 0.8) * 0.05,
        n: 640,
        p: clamp(p.a / 1.1)
      });
      g.restore();
    }
  },
  peek: {
    n: '从边上探出来',
    wide: true,
    back(p) {
      const s = rnd(p.seed) > 0.5 ? 1 : -1,
        R = p.u * 0.17,
        k = back(clamp(p.a / 0.45)) * clamp(p.left / 0.25);
      icon(p.id, p.W / 2 + s * (p.W / 2 + R * (1 - 1.72 * k)), p.H * 0.76, R, p.col, {
        rot: -s * (0.3 + Math.sin(p.b.x * Math.PI) * 0.07),
        n: 400
      });
    }
  },
  cross: {
    n: '从画面穿过',
    wide: true,
    back(p) {
      const many = /^(bird|butterfly|cloud|bee|fish)$/.test(p.id),
        sky = many || /^(plane|kite|swan|whale)$/.test(p.id),
        r = p.H * (p.W > p.H ? 0.12 : 0.07),
        k = p.a / Math.max(2.6, p.a + p.left);
      for (let i = 0; i < (many ? 3 : 1); i++)
        icon(
          p.id,
          p.W + r * 1.3 - (p.W + r * 2.6) * k + i * r * 2.4,
          (sky ? p.H * (0.13 + 0.07 * i) : p.H * 0.87) + Math.sin(p.t * 5 + i) * r * (sky ? 0.18 : 0.04),
          r * (1 - 0.2 * i),
          p.col,
          /* 会飞的扇翅膀，车船一点点颠 */
          {
            rot: Math.sin(p.t * (many ? 3 : 9) + i) * (many ? 0.1 : 0.02),
            sy: p.id === 'butterfly' ? 0.75 + 0.25 * Math.abs(Math.sin(p.t * 9 + i)) : 1
          }
        );
    }
  },
  fall: { n: '往下落', wide: true, back: p => manyIcons(p, 1) },
  rise: { n: '往上飘', wide: true, back: p => manyIcons(p, -1) }
};
/* 四个绕着字转：转到后面的变小，画在字后面 */
function ringOf(p, side) {
  const R = p.u * 0.05;
  for (let i = 0; i < 4; i++) {
    const v = p.t * 1.1 + (i * Math.PI) / 2,
      z = Math.sin(v);
    if (z * side < 0) continue;
    popIcon(
      p.id,
      p.X + Math.cos(v) * Math.min(p.w / 2 + R * 1.6, p.W * 0.47 - R),
      p.Y + z * (p.h / 2 + R * 0.7),
      R * (1 + 0.28 * z),
      p.col,
      p.a - i * 0.08,
      p.t,
      p.b,
      i
    );
  }
}
/* 许多个一起落下来，或者飘上去。靠两边走，不挡字 */
function manyIcons(p, dir) {
  const n = p.W > p.H ? 20 : 16;
  g.save();
  g.globalAlpha *= 0.85 * out(p.a / 0.4) * clamp(p.left / 0.3);
  for (let i = 0; i < n; i++) {
    const k = (rnd(i + 11) + p.a * (0.22 + 0.2 * rnd(i + 3))) % 1,
      r = p.u * (0.024 + 0.032 * rnd(i + 7)) * (1 + 0.12 * p.b.p),
      x = p.W * (i % 2 ? rnd(i) * 0.3 : 1 - rnd(i) * 0.3) + Math.sin(p.t * 1.4 + i) * r;
    icon(p.id, x, p.H * (dir > 0 ? -0.08 + 1.16 * k : 1.08 - 1.16 * k), r, p.col, { rot: Math.sin(p.t + i) * 0.4 });
  }
  g.restore();
}
/* 这一句现在要画的图案，没有就是空。P 是怎么出现；排好字以后调 paint，在写字前后各画一次。
   c 排好的字，X Y 中心，mw 一行最宽，ih 上面让出来多高，live 是一次只看得到几个词的排法：字块当作整行那么宽，图案对着中间 */
function motifOf(L, t, b, col) {
  const m = L.m,
    P = m && PUTS[m.put];
  if (!P || t < (P === PUTS.hop ? L.t : m.t)) return null;
  return {
    P,
    paint(when, c, X, Y, mw, ih, live) {
      if (!P[when]) return;
      const W = cv.width,
        H = cv.height,
        lo = Math.min(...c.items.map(o => o.x - o.q / 2)),
        hi = Math.max(...c.items.map(o => o.x + o.q / 2));
      g.save();
      if (!P.wide) g.globalAlpha *= clamp((L.end - t) / 0.2);
      P[when]({
        ...{ id: m.id, a: t - m.t, t, b, col, left: L.end - t, u: Math.min(W, H), W, H, X, Y, mw, ih, h: c.h },
        w: live ? mw * 0.8 : hi - lo,
        at: live ? { x: 0, y: 0 } : c.items.find(o => o.w === L.W[m.wi]) || c.items[0],
        items: live ? [{ x: 0, w: L.W[0] }] : c.items,
        seed: L.i * 13 + m.wi
      });
      g.restore();
    }
  };
}
