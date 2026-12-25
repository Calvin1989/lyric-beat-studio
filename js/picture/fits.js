/* 画面检查：每句真画一遍，看字有没有出画面、会不会被平台的按钮挡住。画过的记下来，没改就不重画 */
const fitMemo = new Map(),
  fitC = document.createElement('canvas');
const fitKey = s => {
  const x = S.lines[s.i];
  return JSON.stringify([
    [S.ratio, S.icons, S.ink.s, S.theme, fontKey(), S.trOn, S.trS, s.st, s.fxa],
    ['text', 'br', 'tr', 'cb', 'mo', 'lk', 'ly', 'style', 'pos', 'bg', 'em', 'ink', 'icon', 'put'].map(k => x[k] ?? null)
  ]);
};
const fitKnown = s => fitMemo.get(fitKey(s));
/* 量这句话占了画面的哪一块。滚动和底部字幕是统一排的，不用量 */
function measure(s) {
  const k = fitKey(s);
  let b = fitMemo.get(k);
  if (b) return b;
  sizeCanvas(S.ratio, fitC);
  onCanvas(fitC, () => {
    pen.box = null;
    frame(goodAt(s));
    b = pen.box && pen.box.i === s.i ? { ...pen.box } : {};
  });
  if (fitMemo.size > 1500) fitMemo.clear();
  fitMemo.set(k, b);
  return b;
}
/* 这一块有没有碰到按钮、有没有出画面。返回 'safe'、'wide' 或空 */
function clash(b) {
  if (b.x == null) return '';
  const [W, H] = SIZES[S.ratio],
    A = S.ratio === 'v' && SAFE[S.safe] ? SAFE[S.safe].A : [];
  if (b.x < -W * 0.01 || b.y < -H * 0.01 || b.x + b.w > W * 1.01 || b.y + b.h > H * 1.01) return 'wide';
  /* 擦到一点边不算 */
  const m = 12;
  return A.some(([x, y, w, h]) => b.x + b.w - m > x && b.x + m < x + w && b.y + b.h - m > y && b.y + m < y + h) ? 'safe' : '';
}
/* 只挪这一句：找一个挪得最少、缩得最少、又不被挡的位置。找不到返回假 */
function dodge(i) {
  const s = show.find(q => q.i === i);
  if (!s || rowsOn()) return false;
  const b = measure(s);
  if (b.x == null) return false;
  const [W, H] = SIZES[S.ratio],
    p = posOf({ i });
  let best = null;
  for (const z of [1, 0.9, 0.8, 0.7, 0.6, 0.5])
    for (let dy = -H * 0.5; dy <= H * 0.5; dy += 16)
      for (let dx = -W * 0.2; dx <= W * 0.2; dx += 24) {
        const cost = Math.hypot(dx, dy) + (1 - z) * 1400;
        if (best && cost >= best.cost) continue;
        const q = { x: b.cx + dx + (b.x - b.cx) * z, y: b.cy + dy + (b.y - b.cy) * z, w: b.w * z, h: b.h * z };
        if (q.x < W * 0.03 || q.x + q.w > W * 0.97 || q.y < H * 0.02 || q.y + q.h > H * 0.98 || clash(q)) continue;
        best = { cost, dx, dy, z };
      }
  if (!best) return false;
  const x = S.lines[i];
  x.pos = { ...(x.pos || {}), [rk()]: { x: p.x + best.dx / W, y: p.y + best.dy / H, s: p.s * best.z } };
  return true;
}
