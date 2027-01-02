/* 把走过的长卷整幅铺开：片尾镜头往后退，看到一路走来的全画；导出“整幅画报”也用它。
   一格一格地拍。拍的时候远近都不错开（pen.flat），所以一格接一格严丝合缝 */
/* 拍好的格子：前一份片尾用，后一份导出整幅用，两边可能同时在拍，不能共用 */
const paved = [
  { key: '', A: [] },
  { key: '', A: [] }
];
/* 分几行、每行从哪句到哪句、一行分几格拍。在两句中间换行，不把一句话切成两半；换地方的当口优先。
   all 为假是片尾用的：要铺满一屏，一行最多放 R 屏那么长，放不下就从后往前留。
   返回 { R 几行, rows: [{ a 从哪儿起, len 多长, per 分几格 }], tiles: [{ x 正中, step 多宽, r 第几行, c 第几格 }] } */
function scrollPlan(all) {
  const L = world.st.filter(s => s.kind !== 'end'),
    /* 每一句占的地方：到和邻居的正中为止 */
    cut = L.map((s, i) => (i ? (L[i - 1].x + s.x) / 2 : s.x - 0.5)).concat(lastOf(L).x + 0.5),
    full = lastOf(cut) - cut[0],
    R = Math.max(1, all ? Math.round(Math.sqrt(full * 1.2)) : Math.floor(Math.sqrt(full) + 0.12)),
    rows = [];
  if (all) {
    const at = [0];
    for (let r = 1; r < R; r++) {
      const want = cut[0] + (full * r) / R,
        far = i => Math.abs(cut[i] - want) - (L[i].sc !== L[i - 1].sc ? 0.5 : 0);
      let b = lastOf(at) + 1;
      for (let i = b; i < L.length - (R - 1 - r); i++) if (far(i) < far(b)) b = i;
      at.push(b);
    }
    at.push(L.length);
    for (let r = 0; r < R; r++) rows.push({ a: cut[at[r]], len: cut[at[r + 1]] - cut[at[r]] });
  } else
    for (let r = 0, z = L.length; r < R && z > 0; r++) {
      let i = z - 1;
      while (i > 0 && cut[z] - cut[i - 1] <= R + 0.01) i--;
      /* 头一行没铺满，往左多露一点 */
      rows.unshift({ a: cut[i], len: cut[z] - cut[i] });
      z = i;
    }
  for (const q of rows) q.per = Math.max(1, Math.ceil(q.len / 0.99));
  return {
    R: rows.length,
    rows,
    tiles: rows.flatMap((q, r) => Array.from({ length: q.per }, (_, c) => ({ x: q.a + (q.len / q.per) * (c + 0.5), step: q.len / q.per, r, c })))
  };
}
/* 走到 x 时镜头的高低，在天上还是在水里 */
const levelAt = x => {
  const A = world.st.filter(s => s.kind !== 'end'),
    i = A.findIndex(s => s.x >= x),
    q = i < 0 ? lastOf(A) : A[i],
    p = A[i - 1] || q,
    d = q.x - p.x;
  /* 字和照片那一截是平的，只在两句中间升降，字才不会歪 */
  return q === p ? q.y : p.y + (q.y - p.y) * ease((x - p.x - 0.36) / (d - 0.72));
};
/* 再拍 n 格，每格 w 像素宽 */
function snapScroll(n, w = 560, all = false) {
  const key = [world.no, cv.width, cv.height, w, all, pen.mode].join();
  if (paved[+all].key !== key) paved[+all] = { key, A: [], P: scrollPlan(all) };
  const { A: done, P } = paved[+all];
  while (n-- > 0 && done.length < P.tiles.length) {
    const { x, step } = P.tiles[done.length],
      { box, beat, at } = pen,
      lack = lacks.length,
      c = document.createElement('canvas'),
      q = c.getContext('2d'),
      H = cv.height;
    /* 一格正好走 step 那么宽，不到一屏 */
    c.width = Math.round(step * w);
    c.height = Math.round(w * (H / cv.width));
    q.imageSmoothingQuality = 'high';
    Object.assign(pen, { at: null, beat: { ...beat, p: 0 }, flat: 1 });
    /* 要往天上升、往水里潜的那几格，切成竖条，一条条斜着接上去 */
    const A = [0, 1].map(k => levelAt(x + (k - 0.5) * step)),
      N = Math.abs(A[1] - A[0]) > 0.01 || Math.abs(levelAt(x) - A[0]) > 0.01 ? 24 : 1,
      v = step / N;
    for (let i = 0; i < N; i++) {
      const X = x - step / 2 + v * (i + 0.5),
        y0 = levelAt(X - v / 2),
        y1 = levelAt(X + v / 2),
        s = onSheet('scroll', () => drawStrip({ x: X, y: (y0 + y1) / 2, z: 1, i: 0 }, 1e6));
      q.save();
      q.beginPath();
      q.rect((c.width * i) / N, 0, c.width / N + 1, c.height);
      q.clip();
      q.translate((c.width * (i + 0.5)) / N, 0);
      q.scale(c.height / H, c.height / H);
      /* 先平着垫一层，斜着接的时候上下角上才不会漏 */
      if (N > 1) q.drawImage(s, -s.width / 2, 0);
      q.transform(1, (-(y1 - y0) * H) / (v * s.width), 0, 1, 0, 0);
      q.drawImage(s, -s.width / 2, 0);
      q.restore();
    }
    pen.flat = 0;
    Object.assign(pen, { box, beat, at });
    if (lacks.length > lack) return false;
    done.push(c);
  }
  return done.length >= P.tiles.length;
}
/* 整幅画铺在 W × H 里，每行之间露一条纸边。all 为真时每行按自己的长短定高，不裁；片尾每行一样高，多的裁掉 */
function spread(W, H, gap = H * 0.011, all = false) {
  const { A, P } = paved[+all],
    h0 = (H - gap * (P.R + 1)) / P.R;
  let y = gap;
  g.fillStyle = skinNow().rim;
  g.fillRect(0, 0, W, H);
  P.rows.forEach((q, r) => {
    const w = (W - gap * 2) / q.per,
      c0 = A[P.tiles.findIndex(t => t.r === r)],
      ch = c0 ? (w * c0.height) / c0.width : h0,
      h = all ? ch : h0;
    g.save();
    g.beginPath();
    g.rect(gap, y, W - gap * 2, h);
    g.clip();
    /* 一格比一行高，就裁掉上下；地和主角都在偏下的地方，多裁上面 */
    P.tiles.forEach((t, i) => t.r === r && A[i] && g.drawImage(A[i], gap + t.c * w, y - (ch - h) * 0.55, w + 1, ch));
    g.restore();
    y += h + gap;
  });
}
/* 片尾：从最后那一站退出来，一直退到看见整幅 */
function drawScroll(s, t) {
  const W = cv.width,
    H = cv.height,
    a = t - s.t + s.lead;
  snapScroll(99);
  const k = ease(a / 3.4),
    big = onSheet('spread', () => spread(W, H)),
    C = camAt(s.t - s.lead - 1e-3),
    { R, rows } = paved[0].P,
    gap = H * 0.011,
    /* 铺开以后一屏有多宽，镜头最后停的地方在哪儿：从它正好占满画面的时候开始退 */
    w1 = (W - gap * 2) / lastOf(rows).len,
    h1 = (H - gap * (R + 1)) / R,
    cx = W - gap - w1 * (s.x + 0.5 - C.x),
    cy = H - gap - h1 * 0.45 - (w1 * H) / W / 20,
    z = Math.exp(Math.log((W / w1) * C.z) * (1 - k));
  g.save();
  g.translate(W / 2, H / 2);
  g.scale(z, z);
  g.translate(-(cx + (W / 2 - cx) * k), -(cy + (H / 2 - cy) * k));
  g.drawImage(big, 0, 0);
  /* 刚退出来时放得太大会糊，先盖着原来那一帧，慢慢化掉 */
  if (k < 0.3) {
    const last = onSheet('last', () => {
      drawStrip({ x: C.x, y: C.y, z: 1, i: C.i }, t);
      /* 四边化开，看不出是另外盖上去的 */
      for (const [x, y] of [
        [W, 0],
        [0, H]
      ]) {
        const G = g.createLinearGradient(0, 0, x, y),
          e = `rgba(0,0,0,${1 - clamp(k * 40)})`;
        G.addColorStop(0, e);
        G.addColorStop(0.12, '#000');
        G.addColorStop(0.88, '#000');
        G.addColorStop(1, e);
        keepIn(G);
      }
    });
    g.globalAlpha = clamp(1 - k / 0.3);
    g.translate(cx, cy);
    g.scale(w1 / W, w1 / W);
    g.drawImage(last, -W / 2, -H / 2);
  }
  g.restore();
  drawBye(a - 2.6);
}
/* 画一样要存成图的东西：照片没到齐就等一等再画。words 为假就只要画、不写字；as 是带歌词时字怎么放。going 返回假就不画了 */
async function inkSure(fn, going, words, as = null) {
  for (let i = 0; i < 9 && going(); i++) {
    lacks.length = 0;
    pen.mode = words ? as : 'none';
    let r;
    try {
      r = fn();
    } finally {
      pen.mode = null;
    }
    if (!lacks.length) return r;
    await Promise.all(lacks.splice(0));
  }
}
/* 整幅画报，画进画布 P。长卷一行行铺开；大画站远了看，分几块拍了拼起来，近处才清楚。going 返回假就不画了，words 为假就只要画、不写字 */
async function wholePic(P, going = () => true, words = true) {
  const W = cv.width,
    H = cv.height,
    road = world.kind === 'road',
    /* 平时用的是字幕的，画里没有字，画报上就拼进画里 */
    sure = fn => inkSure(fn, going, words, inPic() ? null : 'word'),
    rest = () => new Promise(ok => setTimeout(ok));
  await loadFonts();
  await needWorld();
  if (!going()) return;
  if (road) {
    const { rows } = scrollPlan(true),
      long = Math.max(...rows.map(q => q.len)),
      w = Math.round(Math.min(W * 0.7, 8000 / long, Math.sqrt((PIC_MAX * 0.96) / ((long * long * H * rows.reduce((a, q) => a + 1 / q.len, 0)) / W)))),
      gap = Math.round(w * 0.012);
    while (going() && !(await sure(() => snapScroll(1, w, true)))) await rest();
    if (!going()) return;
    const inner = Math.round(long * w);
    P.width = inner + gap * 2;
    P.height = Math.round(rows.reduce((a, q) => a + ((inner / q.len) * H) / W + gap, gap));
    onCanvas(P, () => spread(P.width, P.height, gap, true));
    paved[1] = { key: '', A: [] };
  } else {
    /* 片尾那样站远了，正好看到全部。一格至少一千来个像素宽，凑近了字也清楚。
       视频里一行往右、一行往左，镜头不用跑远；做成图给人读，就每行都从左往右 */
    const A = world.st.filter(s => s.kind === 'line' || s.kind === 'title'),
      [X, Y] = ['x', 'y'].map(k => [Math.min(...A.map(s => s[k])) - 0.5, Math.max(...A.map(s => s[k])) + 0.5]),
      z = 0.97 / Math.max(X[1] - X[0], Y[1] - Y[0]),
      n = clamp(Math.ceil((X[1] - X[0]) * 0.55), 1, Math.min(4, Math.floor(Math.sqrt(PIC_MAX / (W * H))))),
      rowsRight = fn => {
        /* 每次现取：画小图会把整幅重排一遍，上一块用的已经不是这一份了 */
        const cells = [...world.st.filter(s => !s.all && s.kind !== 'end'), ...world.spare],
          was = cells.map(s => s.x);
        for (const s of cells) if (Math.round(s.y / STEP) % 2) s.x = X[0] + X[1] - s.x;
        /* 每句的字都要在，不照着唱到哪儿淡掉 */
        pen.flat = 1;
        try {
          return fn();
        } finally {
          cells.forEach((s, i) => (s.x = was[i]));
          pen.flat = 0;
        }
      };
    P.width = W * n;
    /* 行数比列数少，上下空着的就不要了 */
    P.height = Math.min(H * n, Math.round(H * n * z * (Y[1] - Y[0] + 0.1)));
    const off = (H * n - P.height) / 2;
    const q = P.ctx || (P.ctx = P.getContext('2d', { alpha: false }));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const C = { x: (X[0] + X[1]) / 2 + (i - (n - 1) / 2) / (z * n), y: (Y[0] + Y[1]) / 2 + (j - (n - 1) / 2) / (z * n), z: z * n, i: 0 },
          c = await sure(() =>
            rowsRight(() =>
              onSheet('whole', () => {
                drawWall(C.x, C.y, C.z);
                through(C, () => drawStrip(C, 1e6));
              })
            )
          );
        if (!going()) return;
        q.drawImage(c, i * W, j * H - off);
        await rest();
      }
  }
  onCanvas(P, () => {
    g.globalAlpha = 0.4;
    g.fillStyle = paperGrain(g);
    g.fillRect(0, 0, P.width, P.height);
    g.globalAlpha = 1;
  });
}
