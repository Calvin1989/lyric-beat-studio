/* 大画的底：整面墙、每一格后面垫的那块纸、散在边上的碎纸。
   墙写成 [哪一种, 颜色, 第二种颜色]。照片的：plaster 灰泥 stucco 粗灰泥 wood 木桌 damask 花墙纸 curtain 幕布；
   画的：kraft 牛皮纸 grid 方格纸 press 报纸 dots 圆点布 check 格子布 stripe 条纹纸 cork 软木板 brick 砖墙 */
const WALL_PICS = { plaster: ['walls', 0], stucco: ['walls', 1], wood: ['table', 0], damask: ['room', 0], curtain: ['stage', 0] },
  /* 人自己换了颜色，墙也跟着换成搭得上的 */
  WALL_COL = { pop: '#f0b22e', retro: '#a5855c', news: '#d8cfbb', night: '#232a4f', sweet: '#f2b6c4', ink: '#d9cfb6', velvet: '#17352f', mint: '#8cc9b5', riso: '#f3e6d2' },
  wallNow = () => {
    const [k, a, b] = myLook().wall;
    return [k, SKINS[S.paper] ? WALL_COL[S.paper] : a, b];
  },
  wallPart = () => WALL_PICS[wallNow()[0]]?.[0];
/* 把一张墙大块的深浅抹平，只留细的纹路，翻着面铺开才看不出是同一张 */
function evenOut(img) {
  const [s, z] = sheetOf(40, 27),
    [c, x] = sheetOf(img.width, img.height);
  z.drawImage(img, 0, 0, 40, 27);
  /* 原图减去它自己糊掉的样子 */
  x.drawImage(img, 0, 0);
  x.globalAlpha = 0.5;
  x.filter = 'invert(1) blur(12px)';
  x.drawImage(s, -60, -60, img.width + 120, img.height + 120);
  x.filter = 'none';
  x.globalAlpha = 1;
  const [d, y] = sheetOf(1600, Math.round((img.height * 1600) / img.width));
  y.filter = 'grayscale(1) contrast(2) brightness(1.55)';
  y.drawImage(c, 0, 0, d.width, d.height);
  return d;
}
/* 画出来的几种底，画在 x 上，大小 w h，a 是底色，b 是花纹 */
const WEAVE = {
  kraft(x, w, h) {
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = i % 2 ? 'rgba(60,34,12,.16)' : 'rgba(255,240,210,.2)';
      x.fillRect(rnd(i) * w, rnd(i + 9e3) * h, 1 + rnd(i + 3e3) * 9, 1 + rnd(i + 5e3) * 1.6);
    }
  },
  grid(x, w, h, b) {
    x.strokeStyle = b + '66';
    for (let k = 0; k * 40 <= w; k++) {
      x.lineWidth = k % 5 ? 1.2 : 2.6;
      x.strokeRect(k * 40, -9, 0.01, h + 18);
      if (k * 40 <= h) x.strokeRect(-9, k * 40, w + 18, 0.01);
    }
  },
  press(x, w, h, b) {
    /* 一栏栏排得密密的小字，隔几段一个黑标题 */
    const col = w / 6;
    x.fillStyle = b;
    for (let c = 0; c < 6; c++)
      for (let y = 14, n = 0; y < h; n++) {
        const s = c * 97 + n * 13,
          big = rnd(s) > 0.94;
        x.globalAlpha = big ? 0.42 : 0.24;
        if (big) {
          for (let k = 0; k < 2; k++, y += 34) x.fillRect(c * col + 14, y, (col - 28) * (k ? 0.5 + 0.4 * rnd(s + 2) : 1), 22);
          y += 10;
        } else {
          for (let X = 0; X < col - 34; ) {
            const q = 9 + rnd(s + X) * 30;
            x.fillRect(c * col + 14 + X, y, Math.min(q, col - 28 - X), 6);
            X += q + 6;
          }
          y += 15;
        }
      }
    x.globalAlpha = 1;
  },
  dots(x, w, h, b) {
    x.fillStyle = b;
    for (let j = 0; j <= 10; j++)
      for (let i = 0; i <= 16; i++) {
        x.beginPath();
        x.arc((i + (j % 2) / 2) * 100, j * 100, 21, 0, 7);
        x.fill();
      }
  },
  check(x, w, h, b) {
    x.fillStyle = b;
    x.globalAlpha = 0.5;
    for (let i = 0; i < w / 160; i++) x.fillRect(i * 160, 0, 80, h);
    for (let j = 0; j < h / 160; j++) x.fillRect(0, j * 160, w, 80);
    x.globalAlpha = 1;
  },
  stripe(x, w, h, b) {
    x.fillStyle = b;
    for (let i = 0; i < w / 160; i++) x.fillRect(i * 160, 0, 80, h);
  },
  brick(x, w, h, b, a) {
    x.fillStyle = b;
    x.fillRect(0, 0, w, h);
    for (let j = 0; j < h / 64; j++)
      for (let i = -1; i < w / 160; i++) {
        const s = i * 31 + j * 57 + 99,
          X = (i + (j % 2) / 2) * 160 + 4,
          Y = j * 64 + 4;
        x.fillStyle = a;
        x.fillRect(X + rnd(s) * 2, Y + rnd(s + 1) * 2, 151, 55);
        x.fillStyle = rnd(s + 2) < 0.5 ? `rgba(0,0,0,${0.16 * rnd(s + 3)})` : `rgba(255,255,255,${0.14 * rnd(s + 3)})`;
        x.fillRect(X, Y, 153, 57);
        x.fillStyle = 'rgba(0,0,0,.16)';
        x.fillRect(X, Y + 52, 153, 5);
      }
    for (let i = 0; i < 5200; i++) {
      x.fillStyle = i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.1)';
      x.fillRect(rnd(i) * w, rnd(i + 9e3) * h, 1 + rnd(i + 3e3) * 6, 1 + rnd(i + 5e3) * 4);
    }
  },
  cork(x, w, h) {
    for (let i = 0; i < 5200; i++) {
      x.fillStyle = ['rgba(70,38,14,.34)', 'rgba(255,224,170,.3)', 'rgba(120,70,30,.3)'][i % 3];
      x.beginPath();
      x.ellipse(rnd(i) * w, rnd(i + 7e3) * h, 2 + rnd(i + 2e3) * 6, 1 + rnd(i + 4e3) * 4, rnd(i + 6e3) * 3, 0, 7);
      x.fill();
    }
  }
};
/* 整面墙，横竖都翻着面铺 */
function wallArt() {
  const [k, a, b = '#2b2320'] = wallNow(),
    from = WALL_PICS[k];
  return baked(['wall', k, a, b].join('|'), from ? [from[0]] : [], () => {
    const raw = from && LAND_RAW[from[0]][from[1]],
      [c, x] = sheetOf(1600, raw ? Math.round((raw.height * 1600) / raw.width) : 960),
      K = skinNow();
    x.fillStyle = a;
    x.fillRect(0, 0, c.width, c.height);
    if (!raw) WEAVE[k](x, c.width, c.height, b, a);
    else {
      const img = ['damask', 'curtain'].includes(k) ? raw : evenOut(raw),
        light = isLight(a) || ['wood', 'damask', 'curtain'].includes(k);
      x.globalCompositeOperation = light ? 'multiply' : 'soft-light';
      if (light && !['plaster', 'stucco'].includes(k)) x.filter = 'grayscale(1) brightness(1.5)';
      if (k === 'plaster' && light) x.filter = 'brightness(1.25)';
      /* 幕布的照片右边是黑的，只用左边 */
      x.drawImage(img, 0, 0, img.width * (k === 'curtain' ? 0.55 : 1), img.height, 0, 0, c.width, c.height);
      if (!light) {
        x.globalCompositeOperation = 'overlay';
        x.globalAlpha = 0.5;
        x.drawImage(img, 0, 0, c.width, c.height);
      }
      x.filter = 'none';
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
    }
    /* 报纸的网点淡淡地盖一层，不抢前面的东西 */
    if (K.dots) {
      const [d, y] = sheetOf(c.width, c.height);
      y.drawImage(c, 0, 0);
      inkDots(y, d.width, d.height, 8);
      x.globalCompositeOperation = 'multiply';
      x.globalAlpha = 0.34;
      x.drawImage(d, 0, 0);
    }
    return c;
  });
}
function drawWall(cx, cy, z) {
  const W = cv.width,
    H = cv.height,
    c = wallArt();
  if (!c) {
    g.fillStyle = skinNow().paper;
    g.fillRect(0, 0, W, H);
    return;
  }
  const w = Math.max(W, H) * 1.1 * z,
    h = (w * c.height) / c.width,
    /* 左右、上下都翻着面铺，没有接缝 */
    ox = W / 2 - cx * W * z,
    oy = H / 2 - cy * H * z;
  for (let j = Math.floor(-oy / h); oy + j * h < H; j++)
    for (let i = Math.floor(-ox / w); ox + i * w < W; i++) {
      g.save();
      g.translate(ox + (i + (i & 1)) * w, oy + (j + (j & 1)) * h);
      g.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1);
      g.drawImage(c, 0, 0, w + 1, h + 1);
      g.restore();
    }
}
/* 每一格后面垫的那块，以 (0,0) 为中心，r 是半径，c 颜色，e 第二种颜色，s 随手的数。返回要剪成什么形状 */
const round = (r, s) => {
    const P = new Path2D(),
      n = 60;
    for (let i = 0; i <= n; i++) P.lineTo(Math.cos((i / n) * 6.2832) * r * (1 + 0.01 * (rnd(s + (i % n)) - 0.5)), Math.sin((i / n) * 6.2832) * r * (1 + 0.01 * (rnd(s + (i % n)) - 0.5)));
    P.closePath();
    return P;
  },
  /* 撕下来的一张，四边毛毛的 */
  tornOf = (w, h, s, j) => {
    const P = new Path2D();
    for (let i = 0; i < 48; i++) {
      const e = Math.floor(i / 12),
        f = (i % 12) / 6 - 1,
        k = (rnd(s + i) - 0.5) * j;
      P.lineTo([f * w, w + k, -f * w, -w + k][e], [-h + k, f * h, h + k, -f * h][e]);
    }
    P.closePath();
    return P;
  },
  arch = (w, h) => {
    const P = new Path2D();
    P.moveTo(-w, h);
    P.lineTo(-w, -h + w);
    P.arc(0, -h + w, w, Math.PI, 0);
    P.lineTo(w, h);
    P.closePath();
    return P;
  },
  spikes = (r, q, n, s) => {
    const P = new Path2D();
    for (let i = 0; i < n * 2; i++) {
      const k = i % 2 ? r * q : r * (0.94 + 0.12 * rnd(s + i));
      P.lineTo(Math.cos((i / n) * Math.PI) * k, Math.sin((i / n) * Math.PI) * k);
    }
    P.closePath();
    return P;
  };
const BACKS = {
  /* 一个圆 */
  disc: (r, c, e, s) => fillIn(round(r, s), c),
  /* 一圈套一圈 */
  rings(r, c, e, s) {
    fillIn(round(r, s), c);
    for (const [k, q] of [
      [0.78, e],
      [0.56, c],
      [0.34, e]
    ]) {
      g.fillStyle = q;
      g.fill(round(r * k, s + k));
    }
  },
  /* 放射的光 */
  rays(r, c, e, s) {
    const P = new Path2D();
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2,
        k = r * (1.12 + 0.1 * rnd(s + i));
      P.moveTo(0, 0);
      P.lineTo(Math.cos(a) * k, Math.sin(a) * k);
      P.lineTo(Math.cos(a + 0.22) * k, Math.sin(a + 0.22) * k);
      P.closePath();
    }
    fillIn(P, c);
  },
  /* 漫画里的爆炸 */
  burst(r, c, e, s) {
    fillIn(spikes(r * 1.16, 0.74, 14, s), e);
    g.fillStyle = c;
    g.fill(spikes(r * 0.95, 0.76, 14, s + 3));
  },
  /* 网点越往外越小 */
  halftone(r, c) {
    g.fillStyle = c;
    const d = r * 0.105;
    for (let y = -14; y <= 14; y++)
      for (let x = -14; x <= 14; x++) {
        const X = (x + (y & 1) / 2) * d * 1.15,
          Y = y * d,
          k = 1 - Math.hypot(X, Y) / (r * 1.2);
        if (k > 0) disc(X, Y, d * 0.62 * Math.sqrt(k));
      }
  },
  /* 撕下来的一张彩纸 */
  torn: (r, c, e, s) => fillIn(tornOf(r * 0.94, r * 1.06, s, r * 0.07), c),
  /* 两张错开叠着 */
  pair(r, c, e, s) {
    g.save();
    g.rotate(-0.13);
    fillIn(tornOf(r * 0.84, r * 0.98, s, r * 0.05), e);
    g.restore();
    g.save();
    g.rotate(0.07);
    fillIn(tornOf(r * 0.84, r * 0.98, s + 9, r * 0.05), c);
    g.restore();
  },
  /* 条纹、格子、圆点的花纸 */
  cloth(r, c, e, s) {
    const P = tornOf(r * 0.98, r * 1.02, s, r * 0.03);
    fillIn(P, c);
    g.save();
    g.clip(P);
    g.translate(-r, -r * 1.05);
    g.scale(r / 420, r / 420);
    WEAVE[['stripe', 'check', 'dots'][s % 3]](g, 880, 900, e);
    g.restore();
  },
  /* 一张报纸 */
  press(r, c, e, s) {
    const P = tornOf(r * 0.9, r * 1.08, s, r * 0.05);
    fillIn(P, '#eee5d0');
    g.save();
    g.clip(P);
    g.translate(-r * 0.92, -r * 1.08);
    g.scale(r / 560, r / 560);
    WEAVE.press(g, 1050, 1240, '#2b2622');
    g.restore();
  },
  /* 方格纸 */
  graph(r, c, e, s) {
    const P = tornOf(r * 0.94, r * 1.04, s, r * 0.02);
    fillIn(P, '#f5efdd');
    g.save();
    g.clip(P);
    g.translate(-r, -r * 1.06);
    g.scale(r / 360, r / 360);
    WEAVE.grid(g, 760, 780, c);
    g.restore();
  },
  /* 拱门 */
  arch(r, c, e) {
    fillIn(arch(r * 0.82, r * 1.12), c);
    g.strokeStyle = e;
    g.lineWidth = r * 0.025;
    g.stroke(arch(r * 0.74, r * 1.04));
  },
  /* 从实景里剪下来的一块：圆的、拱形的，或者一张带白边的照片 */
  view(r, c, e, s, pl) {
    const k = s % 3,
      w = r * [1, 0.84, 1.16][k],
      h = r * [1, 1.1, 0.86][k],
      P = k === 0 ? round(r, s) : k === 1 ? arch(w, h) : tornOf(w, h, s, r * 0.012),
      m = r * 0.05,
      Q = k === 0 ? round(r + m, s) : k === 1 ? arch(w + m, h + m) : tornOf(w + m, h + m, s, r * 0.012),
      sky = LAND_RAW['sky_' + viewSky(pl)],
      img = LAND_RAW[pl];
    fillIn(Q, skinNow().rim);
    if (!img || !sky) return;
    g.save();
    g.clip(P);
    const a = toned(sky[0], false),
      b = toned(img[0], PLACES[pl].lit, pl),
      z = (h * 2) / 760,
      o = PLACE_PICS[pl];
    g.drawImage(a, -w * 1.02, -h * 1.02, Math.max(w * 2.04, h * 3), h * 1.7);
    g.drawImage(b, -w - rnd(s) * Math.max(0, 1920 * z - w * 2), Math.max(h * 0.16 - o.hy * z, h - o.h * z), b.width * z, b.height * z);
    g.restore();
  }
};
const viewSky = pl => (PLACES[pl]?.lit || PLACES[pl]?.dark ? 'night' : ['day', 'dusk', 'pink', 'breeze'][hashOf(pl) % 4]);
function fillIn(P, c) {
  castOn(Math.min(cv.width, cv.height) * 0.7);
  g.fillStyle = c;
  g.fill(P);
  castOff();
  grainIn(P);
}
/* 两种颜色差多少，0 到 765 */
const apart_ = (a, b) => hex(a).reduce((s, v, i) => s + Math.abs(v - hex(b)[i]), 0);
/* 给每一格发一块底。像发牌一样轮着来：一副发完才有第二块一样的，'' 是这一格什么都不垫 */
function dealBacks(cells, sd) {
  const K = skinNow(),
    st = styleNow(),
    shuffle = (A, k) => A.map((v, i) => [rnd(sd + k * 31 + i * 7), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]),
    wall = wallNow()[1],
    cols = [...new Set([...K.cut.flat(), K.band, K.paper])].filter(c => apart_(c, wall) > 120),
    deck = [];
  let col = '',
    last = '';
  cells.forEach((s, i) => {
    /* 剩下的都和上一块一样，就再添一副 */
    if (deck.every(k => k === last)) deck.push(...shuffle(st.backs.split(' '), i));
    const [kind] = deck.splice(
        deck.findIndex(k => k !== last),
        1
      ),
      A = cols.filter(c => c !== col),
      c = A[Math.floor(rnd(sd + i * 13) * A.length)] || K.band,
      E = A.filter(q => q !== c && apart_(q, c) > 160),
      views = st.views.split(' ');
    last = kind;
    if (kind === '-') return;
    col = c;
    s.back = { kind, c, e: E[Math.floor(rnd(sd + i * 17) * E.length)] || K.paper, n: Math.floor(rnd(sd + i * 19) * 97), k: 0.86 + 0.3 * rnd(sd + i * 23), pl: views[(i + sd) % views.length] };
  });
}
function drawBack(s, q, X, t) {
  const B = s.back;
  if (!B) return;
  const W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    big = formOf(s) === 'big',
    b = big || formOf(s) === 'balloons' ? { x: 0, y: 0.45 } : q.H[0],
    y = big || b.mid || q.air ? b.y : b.y - b.h * 0.45,
    /* 存小一点再放大，省内存，纸片看不出来 */
    Z = B.kind === 'view' ? 1 : 0.75,
    r = u * (q.wide ? 0.39 : 0.43) * B.k * Z,
    view = B.kind === 'view';
  if (view && !(LAND_RAW[B.pl] && LAND_RAW['sky_' + viewSky(B.pl)])) {
    if (pen.warm) pen.warm.left = true;
    else lacks.push(Promise.all([needPart(B.pl), needPart('sky_' + viewSky(B.pl))]));
    return;
  }
  g.save();
  g.translate(X + b.x * W, y * H);
  g.rotate((rnd(s.seed + 61) - 0.5) * 0.2 + (['rays', 'burst'].includes(B.kind) ? Math.floor(t * 2) * 0.02 : 0));
  g.scale(1 / Z, 1 / Z);
  sprite(['back', B.kind, B.c, B.e, B.n, view ? B.pl : ''].join('|'), r * 2.5, r * 2.5, () => BACKS[B.kind](r, B.c, B.e, B.n, B.pl));
  g.restore();
}
/* 散在边上的碎纸：报纸条、胶带、星星、邮票、箭头。编号都是 # 开头，和照片混着用 */
const SCRAPS = {
  '#clip'(r, c, s) {
    const P = tornOf(r * 0.9, r * 0.62, s, r * 0.12);
    fillIn(P, '#eee5d0');
    g.save();
    g.clip(P);
    g.translate(-r, -r * 0.66 - (s % 4) * r * 0.3);
    g.scale(r / 300, r / 300);
    WEAVE.press(g, 1050, 900, '#2b2622');
    g.restore();
  },
  '#tape'(r, c, s) {
    const P = new Path2D(),
      w = r,
      h = r * 0.24;
    for (let i = 0; i <= 6; i++) P.lineTo(-w + (i % 2) * h * 0.3, -h + (i / 6) * h * 2);
    for (let i = 6; i >= 0; i--) P.lineTo(w - (i % 2) * h * 0.3, -h + (i / 6) * h * 2);
    P.closePath();
    g.globalAlpha = 0.86;
    fillIn(P, c);
    if (s % 2) {
      g.save();
      g.clip(P);
      g.fillStyle = '#ffffff66';
      for (let i = -6; i < 7; i++) g.fillRect(i * r * 0.2, -h, r * 0.08, h * 2);
      g.restore();
    }
  },
  '#star': (r, c, s) => fillIn(spikes(r * 0.8, 0.46, 5, s), c),
  '#stamp'(r, c) {
    const w = r * 0.6,
      h = r * 0.74,
      P = new Path2D();
    P.rect(-w, -h, w * 2, h * 2);
    for (let i = 0; i <= 8; i++)
      for (const [x, y] of [
        [-w + (i / 8) * w * 2, -h],
        [-w + (i / 8) * w * 2, h],
        [-w, -h + (i / 8) * h * 2],
        [w, -h + (i / 8) * h * 2]
      ]) {
        P.moveTo(x + r * 0.05, y);
        P.arc(x, y, r * 0.05, 0, 7);
      }
    fillIn(P, skinNow().paper);
    g.fillStyle = c;
    g.fillRect(-w * 0.76, -h * 0.8, w * 1.52, h * 1.6);
    g.fillStyle = skinNow().paper;
    disc(0, -h * 0.1, w * 0.4);
    g.fillRect(-w * 0.5, h * 0.48, w, h * 0.1);
  },
  '#arrow'(r, c) {
    const P = new Path2D();
    for (const [x, y] of [
      [-0.9, -0.2],
      [0.15, -0.2],
      [0.15, -0.55],
      [0.95, 0],
      [0.15, 0.55],
      [0.15, 0.2],
      [-0.9, 0.2]
    ])
      P.lineTo(x * r, y * r);
    P.closePath();
    fillIn(P, c);
  }
};
function drawScrap(o, x, y, h, r) {
  const K = skinNow(),
    C = [K.band, K.cut[0][1], K.cut[1][1], K.cut[0][0], K.plate[1][0]];
  const c = C[o.seed % C.length];
  g.save();
  g.translate(x, y);
  g.rotate(r);
  sprite([o.id, c, o.seed % 5].join('|'), h * 1.3, h * 1.3, () => SCRAPS[o.id](h * 0.5, c, o.seed % 5));
  g.restore();
}
