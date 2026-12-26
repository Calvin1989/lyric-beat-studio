/* frame(t) 画出第 t 秒的一帧，预览和导出用的是同一个函数 */
function stage(x, L, t, b) {
  if (mediaOf(x)) photo(x, L, t, b);
  else SCENES[x.st].draw(L, t, b);
}
/* 把一句歌词悄悄画一遍，只为知道每个字摆在哪、什么颜色 */
function whereIs(L, t) {
  const box = pen.box,
    big = pen.big,
    b = pen.beat;
  pen.spot = null;
  pen.big = L.cho && S.boost !== 'off' ? 1 + 0.16 * Math.min(1.3, BOOST[S.boost] || 1) : 1;
  pen.mute = true;
  onSheet('probe', () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    stage(L, L, t, beatAt(t));
  });
  Object.assign(pen, { box, big, beat: b, mute: false });
  return pen.spot;
}
/* 副歌加强：镜头随拍子推拉，开头闪白一次，之后每 16 拍轻闪一次（频率很低，不会晃眼） */
const BOOST = { soft: 0.6, mid: 1, hard: 1.6 };
function frame(t) {
  if (pen.clear) textOnly(t);
  else scene(t);
  extras(t);
}
/* 只有字、背景透明的一帧，给剪辑软件叠加用 */
function textOnly(t) {
  const b = (pen.beat = beatAt(t)),
    L = lineAt(t),
    on = L && t < L.end ? L : null;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.clearRect(0, 0, cv.width, cv.height);
  pen.box = null;
  if (!show.length) return;
  pen.big = on && on.cho && S.boost !== 'off' ? 1.16 : 1;
  if (!on || !rowsOn()) lyric(on, t, b, { ...KEY_TEXT(on), shade: 1 });
  pen.big = 1;
  if (!L && !ktvSoon(t)) titleOut(t, show[0].st);
  spectrum(t);
  if (rowsOn()) rows(on, t);
}
function scene(t) {
  const b = (pen.beat = beatAt(t)),
    own = rowsOn();
  let i = -1;
  for (let k = 0; k < show.length && show[k].t <= t; k++) i = k;
  /* 滚动和底部字幕由 rows 统一写，背景就当这里没有歌词 */
  const L = i >= 0 && t < show[i].end && !own ? show[i] : null,
    x = show[Math.max(0, i)],
    W = cv.width,
    H = cv.height;
  g.globalAlpha = 1;
  pen.box = null;
  if (!x) {
    SCENES[S.style === 'auto' ? 0 : +S.style].draw(null, t, b);
    title(0);
    spectrum(t);
    finish(t);
    return;
  }
  if (i < 0) {
    stage(x, null, t, b);
    if (!ktvSoon(t)) titleOut(t, x.st);
    spectrum(t);
    if (ktvSoon(t)) rows(null, t);
    keyed(x) || finish(t);
    return;
  }
  const look = q => (S.lines[q.i].bg && mediaOf(q) ? S.lines[q.i].bg : q.st),
    cho = x.cho && S.boost !== 'off' ? BOOST[S.boost] || 1 : 0,
    big = cho ? 1 + 0.16 * Math.min(1.3, cho) : 1;
  /* 正在换场的是哪两段：刚进来的这一段，或者马上要进来的下一段 */
  let C = null;
  for (const [p, q] of [
    [show[i - 1], x],
    [x, show[i + 1]]
  ])
    if (!C && p && q && look(p) !== look(q)) {
      const c = cutAt(p, q);
      if (t >= c.a && t < c.a + c.D) C = { ...c, p, x: q };
    }
  /* 副歌开头，字正在炸开重拼 */
  let B = null;
  if (S.burst && !own)
    for (const q of [x, show[i + 1]]) {
      const p = q && show[show.indexOf(q) - 1];
      if (!q || !q.cho || q.t !== q.s0 || (p && p.cho && p.sec === q.sec) || Math.abs(t - q.t) > 3) continue;
      const m = prepBurst(p, q, whereIs);
      if (t >= m.a && m.W.length) B = { m, p, q };
    }
  const gone = B && B.m.live && B.p === x ? null : L;
  pen.big = big;
  g.save();
  if (cho) {
    const u = t - x.s0,
      bar = (b.i % 4 === 0 ? 1 : 0.35) * b.p,
      z = 1.015 + cho * (0.03 * bar + 0.022 * (0.5 - 0.5 * Math.cos((b.x * Math.PI) / 8)) + 0.09 * Math.exp(-u * 4)),
      r = cho * 0.006 * Math.sin((b.x * Math.PI) / 4);
    g.translate(W / 2, H / 2);
    g.rotate(r);
    g.scale(z + Math.abs(r) * 1.9, z + Math.abs(r) * 1.9);
    g.translate(-W / 2, -H / 2);
  }
  if (!C) stage(x, gone, t, b);
  else {
    const mine = C.x === x,
      old = () => {
        pen.big = mine ? 1 : big;
        stage(C.p, mine ? null : gone, t, b);
      },
      now = () => {
        pen.big = mine ? big : 1;
        stage(C.x, mine ? L : null, t, b);
      },
      u = (t - C.a) / C.D;
    if (C.id === 'basic') {
      old();
      g.save();
      wipe(C.x.st, out(u));
      now();
      g.restore();
    } else {
      g.save();
      CUTS[C.id].draw(clamp(u), old, now, {
        seed: C.x.sec * 13 + 5,
        k: SCENES[C.x.st].font,
        ch: ([...S.lines[C.x.i].text].find(c => /[\p{L}\p{N}]/u.test(c)) || 'O').toUpperCase()
      });
      g.restore();
    }
  }
  if (B) drawBurst(B.m, t);
  g.restore();
  pen.big = 1;
  spectrum(t);
  if (own) rows(t < show[i].end ? show[i] : null, t);
  keyed(x) || finish(t);
  const G = GAPS[GAPS.length - 1];
  if (G && G.kind === 'out' && dur - t < 1) {
    g.save();
    g.globalAlpha = 1 - clamp(dur - t);
    g.fillStyle = '#000000';
    g.fillRect(0, 0, W, H);
    g.restore();
  }
  if (cho && !keyed(x)) {
    const u = t - x.s0;
    let f = u < 0.5 ? 0.8 * Math.exp(-u * 7) : 0;
    const q = b.i - beatAt(x.s0).i;
    if (q > 0 && q % 16 === 0) f = Math.max(f, 0.26 * b.p);
    f *= Math.min(1, cho);
    if (f > 0.01) {
      g.save();
      g.globalAlpha = f;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, W, H);
      g.restore();
    }
  }
}
/* 换场方式随画面变：圆形展开、斜向推开、从下往上、百叶窗 */
function wipe(st, p) {
  const W = cv.width,
    H = cv.height;
  g.beginPath();
  if (st % 4 === 0) g.arc(W / 2, H / 2, Math.max(1, p * Math.hypot(W, H) * 0.52), 0, 7);
  else if (st % 4 === 1) {
    const x = (W + H) * p;
    g.moveTo(0, 0);
    g.lineTo(x, 0);
    g.lineTo(x - H, H);
    g.lineTo(0, H);
  } else if (st % 4 === 2) g.rect(0, H * (1 - p), W, H);
  else for (let i = 0; i < 10; i++) g.rect((W * i) / 10, 0, (W / 10) * p + 1, H);
  g.clip();
}
/* 片头：plain 字直接放在画面上，颜色跟第一句歌词走；box 垫一块深红底；off 不要片头 */
const CARDS = { plain: '直接放在画面上', box: '垫一块底色', off: '不显示' };
const titleMemo = new WeakMap();
function titleInk(L) {
  if (!L || pen.clear) return '#ffffff';
  if (SCENES[L.st].ink && !mediaOf(L)) return SCENES[L.st].ink;
  const id = [cv.width, L.st, S.theme, S.lines[L.i].bg, S.lines[L.i].who].join('|'),
    m = titleMemo.get(L);
  if (m && m.id === id) return m.col;
  const p = whereIs(L, L.t + 0.05),
    col = (p && p.col) || '#ffffff';
  titleMemo.set(L, { id, col });
  return col;
}
/* 第一句之前的片头，快到时间就淡出 */
function titleOut(t, k) {
  const e = titleEnd();
  if (t >= e) return;
  g.save();
  g.globalAlpha = clamp((e - t) / 0.4);
  title(k);
  g.restore();
}
function title(k) {
  const W = cv.width,
    H = cv.height,
    box = S.card === 'box';
  if (S.card === 'off' || (!S.ttl && !S.sub)) return;
  const T = SCENES[k].font,
    c = fit(
      'T' + k + S.ttl,
      toks(S.ttl || ' ').map(w => ({ ...w, t: -1 })),
      T,
      W * (box ? 0.7 : 0.8),
      H * (box ? 0.32 : 0.36),
      1.05,
      box ? 190 : 240
    ),
    h = c.h + (S.sub ? 110 : 0) + 90,
    y = H * (SCENES[k].ty || 0.5),
    col = box ? '#ffe9e2' : titleInk(show[0]),
    draw = () => {
      g.fillStyle = col;
      for (const o of c.items) word(o, T, c.z, 9, W / 2, y - (S.sub ? 46 : 0), { mo: 'pop', lk: 'plain' }, col);
      if (!S.sub) return;
      const z = box ? 44 : 54;
      g.font = trFont(z);
      const w = g.measureText(S.sub).width;
      if (w > W * 0.7) g.font = trFont((z * W * 0.7) / w);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = box ? '#ffb48f' : col;
      g.fillText(S.sub, W / 2, y + h / 2 - 76);
    };
  if (box) {
    g.fillStyle = '#5a1024';
    g.fillRect(W * 0.11, y - h / 2, W * 0.78, h);
    draw();
    return;
  }
  const s = onSheet('title', draw),
    light = toLab(hex(col))[0] > 0.6;
  castInk(s, light ? '#0b0710' : '#fffaf0', light ? 30 : 26, 0, light ? 6 : 0, light ? 0.75 : 0.9);
  lay(s);
}
