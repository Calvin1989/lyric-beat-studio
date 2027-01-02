/* 把走过的长卷整幅铺开：片尾镜头往后退，看到一路走来的全画；导出“整幅长画”也用它。
   一格一格地拍。拍的时候远近都不错开（pen.flat），所以一格接一格严丝合缝 */
/* 拍好的格子：前一份片尾用，后一份导出整幅用，两边可能同时在拍，不能共用 */
const paved = [
  { key: '', A: [] },
  { key: '', A: [] }
];
/* 一共走了多长，分几格拍。all 为假是片尾用的：正好铺满一屏，太长就从后往前留 */
function scrollPlan(all) {
  const L = world.st.filter(s => s.kind !== 'end'),
    end = lastOf(L).x + 0.5,
    full = end - L[0].x + 0.5,
    /* 铺满一屏时，行数就是每行放下的屏数 */
    rows_ = Math.max(1, all ? Math.round(Math.sqrt(full * 1.2)) : Math.floor(Math.sqrt(full) + 0.12)),
    len = all ? full : Math.min(full, rows_ * rows_),
    per = Math.max(1, Math.ceil(len / rows_ / 0.99));
  return { rows: rows_, per, n: rows_ * per, step: len / (rows_ * per), a: end - len + len / (rows_ * per) / 2 };
}
/* 走到 x 时镜头的高低，在天上还是在水里 */
const levelAt = x => {
  const A = world.st.filter(s => s.kind !== 'end'),
    i = A.findIndex(s => s.x >= x),
    q = i < 0 ? lastOf(A) : A[i],
    p = A[i - 1] || q;
  return q === p ? q.y : p.y + (q.y - p.y) * ease((x - p.x) / (q.x - p.x));
};
/* 再拍 n 格，每格 w 像素宽 */
function snapScroll(n, w = 560, all = false) {
  const key = [world.no, cv.width, cv.height, w, all].join();
  if (paved[+all].key !== key) paved[+all] = { key, A: [], P: scrollPlan(all) };
  const { A: done, P } = paved[+all];
  while (n-- > 0 && done.length < P.n) {
    const x = P.a + P.step * done.length,
      { box, beat, at } = pen,
      lack = lacks.length,
      c = document.createElement('canvas'),
      q = c.getContext('2d'),
      H = cv.height;
    /* 一格正好走 step 那么宽，不到一屏 */
    c.width = Math.round(P.step * w);
    c.height = Math.round(w * (H / cv.width));
    q.imageSmoothingQuality = 'high';
    Object.assign(pen, { at: null, beat: { ...beat, p: 0 }, flat: 1 });
    /* 要往天上升、往水里潜的那几格，切成竖条，一条条斜着接上去 */
    const A = [0, 1].map(k => levelAt(x + (k - 0.5) * P.step)),
      N = Math.abs(A[1] - A[0]) > 0.01 || Math.abs(levelAt(x) - A[0]) > 0.01 ? 8 : 1,
      v = P.step / N;
    for (let i = 0; i < N; i++) {
      const X = x - P.step / 2 + v * (i + 0.5),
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
  return done.length >= P.n;
}
/* 整幅画铺在 W × H 里，每行之间露一条纸边 */
function spread(W, H, gap = H * 0.011, all = false) {
  const {
      A,
      P: { rows: R, per }
    } = paved[+all],
    K = skinNow(),
    h = (H - gap * (R + 1)) / R,
    w = (W - gap * 2) / per;
  g.fillStyle = K.rim;
  g.fillRect(0, 0, W, H);
  for (let r = 0; r < R; r++) {
    const y = gap + r * (h + gap);
    g.save();
    g.beginPath();
    g.rect(gap, y, W - gap * 2, h);
    g.clip();
    for (let i = 0; i < per; i++) {
      const c = A[r * per + i];
      if (!c) continue;
      const ch = (w * c.height) / c.width;
      /* 一格比一行高，就裁掉上下；地和主角都在偏下的地方，多裁上面 */
      g.drawImage(c, gap + i * w, y - (ch - h) * 0.55, w + 1, ch);
    }
    g.restore();
  }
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
    { rows: R, per, step } = paved[0].P,
    gap = H * 0.011,
    /* 铺开以后一屏有多宽，镜头最后停的地方在哪儿：从它正好占满画面的时候开始退 */
    w1 = (W - gap * 2) / per / step,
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
        g.globalCompositeOperation = 'destination-in';
        g.fillStyle = G;
        g.fillRect(0, 0, W, H);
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
/* 整幅长画，画进画布 P。长卷一行行铺开；大画站远了看，分几块拍了拼起来，近处才清楚。going 返回假就不画了 */
async function wholePic(P, going = () => true) {
  const W = cv.width,
    H = cv.height,
    road = world.kind === 'road',
    /* 缺的照片到齐了再画一遍 */
    sure = async fn => {
      for (let i = 0; i < 9 && going(); i++) {
        lacks.length = 0;
        const r = fn();
        if (!lacks.length) return r;
        await Promise.all(lacks.splice(0));
      }
    },
    rest = () => new Promise(ok => setTimeout(ok));
  await loadFonts();
  await needWorld();
  if (!going()) return;
  if (road) {
    const { rows: R, per, step } = scrollPlan(true),
      w = Math.round(Math.min(W * 0.7, 8000 / (per * step))),
      gap = Math.round(w * 0.012);
    while (going() && !(await sure(() => snapScroll(1, w, true)))) await rest();
    if (!going()) return;
    P.width = Math.round(per * step * w) + gap * 2;
    P.height = Math.round((w * H) / W) * R + gap * (R + 1);
    onCanvas(P, () => spread(P.width, P.height, gap, true));
    paved[1] = { key: '', A: [] };
  } else {
    /* 片尾那样站远了，正好看到全部 */
    const A = world.st.filter(s => s.kind === 'line' || s.kind === 'title'),
      [X, Y] = ['x', 'y'].map(k => [Math.min(...A.map(s => s[k])) - 0.5, Math.max(...A.map(s => s[k])) + 0.5]),
      z = 0.97 / Math.max(X[1] - X[0], Y[1] - Y[0]),
      n = clamp(Math.floor(0.55 / z), 1, 4);
    P.width = W * n;
    P.height = H * n;
    const q = P.ctx || (P.ctx = P.getContext('2d', { alpha: false }));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const C = { x: (X[0] + X[1]) / 2 + (i - (n - 1) / 2) / (z * n), y: (Y[0] + Y[1]) / 2 + (j - (n - 1) / 2) / (z * n), z: z * n, i: 0 },
          c = await sure(() =>
            onSheet('whole', () => {
              drawWall(C.x, C.y, C.z);
              through(C, () => drawStrip(C, 1e6));
            })
          );
        if (!going()) return;
        q.drawImage(c, i * W, j * H);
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
