/* 盖在最上面的小东西：跟着音乐跳的频谱、进度条、水印。频谱在歌词下面，另外两样在最上面 */
const SPECS = { '': '不显示', bars: '底部柱子', wave: '底部波浪', side: '左右两侧' },
  BARS = { '': '不显示', line: '底部细条', time: '带时间' },
  SPOTS = { rt: '右上角', lt: '左上角', rb: '右下角', lb: '左下角' };
/* 自己定的颜色后面补上 ff，整套配色（theme.js）看到就原样用 */
const decoCol = () => S.deco + 'ff';
/* 整首歌快放完时画面会变黑，这些也跟着淡出 */
const fadeOut = t => {
  const G = lastOf(GAPS);
  return G && G.kind === 'out' ? clamp(dur - t) : 1;
};
/* 带时间的进度条在哪一条线上。竖屏最下面是平台的按钮，放在它们上面 */
const barLine = () => cv.height * (shapeOf() === 'v' ? 0.79 : 0.945);
/* 最下面这些东西占到哪里，字幕和水印要在它们上面 */
function floorOf() {
  const m = Math.min(cv.width, cv.height),
    low = S.spec === 'bars' || S.spec === 'wave';
  if (S.bar === 'time') return barLine() - m * (low ? 0.17 : 0.04);
  return cv.height - m * (low ? 0.14 : S.bar ? 0.02 : 0);
}
function spectrum(t) {
  if (!S.spec || pen.bare) return;
  const W = cv.width,
    H = cv.height,
    v = W < H,
    m = Math.min(W, H),
    /* 有带时间的进度条时，柱子和波浪就从进度条上面长出来 */
    on = S.bar === 'time' && S.spec !== 'side',
    X = on ? W * 0.05 : 0,
    Q = W - X * 2,
    Y = on ? barLine() - m * 0.03 : H,
    top_ = on ? 0.12 : 0.17;
  g.save();
  g.globalAlpha = 0.85 * fadeOut(t);
  g.fillStyle = decoCol();
  if (S.spec === 'wave') {
    for (const [j, a] of [
      [0, 0.3],
      [1, 0.45],
      [2, 0.8]
    ]) {
      g.globalAlpha = a * fadeOut(t);
      g.beginPath();
      g.moveTo(X, Y);
      for (let i = 0; i <= 64; i++) {
        const p = i / 64,
          e = band(Math.abs(p * 2 - 1) * 0.8 + j * 0.06, t) ** 1.4,
          sway = 0.72 + 0.28 * Math.sin(p * (9 + j * 4) + t * (2.2 - j * 0.6));
        g.lineTo(X + p * Q, Y - m * (0.018 + top_ * (1 - j * 0.26) * e * sway) * (on ? clamp(Math.min(p, 1 - p) / 0.06) : 1));
      }
      g.lineTo(X + Q, Y);
      g.fill();
    }
  } else if (S.spec === 'side') {
    const N = v ? 40 : 26,
      s = H / N;
    for (let i = 0; i < N; i++) {
      const e = band(Math.abs(i - (N - 1) / 2) / (N / 2), t) ** 1.5,
        w = m * (0.008 + 0.13 * e);
      for (const x of [0, W - w]) {
        g.beginPath();
        g.roundRect(x, i * s + s * 0.24, w, s * 0.52, s * 0.2);
        g.fill();
      }
    }
  } else {
    const N = v ? 36 : 72,
      s = Q / N;
    for (let i = 0; i < N; i++) {
      const h = m * (0.006 + top_ * band(i / (N - 1), t) ** 1.5);
      g.beginPath();
      g.roundRect(X + i * s + s * 0.2, Y - h, s * 0.6, on ? h : h + s, s * 0.22);
      g.fill();
    }
  }
  g.restore();
}
function progress(t) {
  if (!S.bar || pen.bare) return;
  const W = cv.width,
    H = cv.height,
    m = Math.min(W, H),
    /* 只导出高潮时，按那一段算 */
    a = S.clip ? S.clip.a : 0,
    z = S.clip ? S.clip.b : dur,
    p = clamp((t - a) / (z - a));
  g.save();
  g.globalAlpha = fadeOut(t);
  if (S.bar === 'line') {
    const h = Math.max(4, m * 0.009);
    g.fillStyle = '#00000059';
    g.fillRect(0, H - h, W, h);
    g.fillStyle = decoCol();
    g.fillRect(0, H - h, W * p, h);
  } else {
    const y = barLine(),
      f = m * 0.03,
      h = m * 0.007;
    g.font = trFont(f);
    g.textBaseline = 'middle';
    const T = [fmt(clamp(t, a, z) - a), fmt(z - a)],
      w = g.measureText('00:00').width,
      x0 = W * 0.05 + w + f * 0.6,
      x1 = W * 0.95 - w - f * 0.6;
    g.lineJoin = 'round';
    g.lineWidth = f * 0.16;
    g.strokeStyle = '#00000080';
    g.fillStyle = decoCol();
    g.textAlign = 'right';
    g.strokeText(T[0], x0 - f * 0.6, y);
    g.fillText(T[0], x0 - f * 0.6, y);
    g.textAlign = 'left';
    g.strokeText(T[1], x1 + f * 0.6, y);
    g.fillText(T[1], x1 + f * 0.6, y);
    const bar = (q, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x0, y - h / 2, Math.max(h, (x1 - x0) * q), h, h / 2);
      g.fill();
    };
    bar(1, '#00000066');
    bar(1, '#ffffff4d');
    bar(p, decoCol());
    disc(x0 + (x1 - x0) * p, y, h * 1.7);
  }
  g.restore();
}
function watermark(t) {
  const w = S.logo,
    pic_ = w.img && MEDIA[w.img];
  if (pen.bare || (!w.t && !pic_)) return;
  const W = cv.width,
    H = cv.height,
    m = Math.min(W, H),
    v = shapeOf() === 'v',
    f = m * 0.036 * w.s,
    e = m * 0.04,
    right = w.at[0] === 'r',
    top_ = w.at[1] === 't';
  let ih = pic_ ? m * 0.085 * w.s : 0,
    iw = pic_ ? (ih * pic_.w) / pic_.h : 0;
  if (iw > W * 0.4) {
    ih *= (W * 0.4) / iw;
    iw = W * 0.4;
  }
  g.save();
  g.globalAlpha = w.o * fadeOut(t);
  g.font = trFont(f);
  const h = Math.max(ih, w.t ? f * 1.3 : 0),
    /* 竖屏上下两头会被平台的按钮挡住 */
    y = top_
      ? (v ? H * 0.095 : e) + h / 2
      : Math.min(H * (v ? 0.78 : 1) - e, floorOf() - m * (['sub', 'ktv'].includes(S.mode) ? 0.19 : 0.012)) - h / 2,
    gap = w.t && ih ? f * 0.45 : 0,
    tw = w.t ? g.measureText(w.t).width : 0,
    x = right ? W - e - iw - gap - tw : e;
  if (pic_) g.drawImage(pic(pic_), x, y - ih / 2, iw, ih);
  if (w.t) {
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = f * 0.1;
    g.strokeStyle = '#00000059';
    g.strokeText(w.t, x + iw + gap, y);
    g.fillStyle = '#ffffffff';
    g.fillText(w.t, x + iw + gap, y);
  }
  g.restore();
}
function extras(t) {
  progress(t);
  watermark(t);
}
