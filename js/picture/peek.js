/* 看一眼别的样子：在一份抄出来的项目上换好，画一帧，再把原来的排回去。原来的项目一点不动 */
const twin = P => ({ ...P, lines: P.lines.map(x => ({ ...x })) });
/* 拿哪一句来画：第一段的第二句。每套模板最有代表性的背景排在第一段，段尾那句又会赶上转场 */
const sampleAt = L => clamp(L.filter(x => x.sec === L[0].sec).length - 2, 0, 1);
function peek(change, c) {
  const keep = S;
  setState(twin(keep));
  try {
    /* 还在听歌，时间没出来：先假装前几句四秒一句，只为画小图 */
    if (S.lines.every(x => x.t == null)) S.lines.slice(0, 8).forEach((x, i) => (x.t = Math.min(4, dur / 10) * (i + 0.5)));
    change(S);
    build();
    const s = show[Math.min(sampleAt(S.lines), show.length - 1)];
    if (s) onCanvas(c, () => frame(goodAt(s)));
  } finally {
    setState(keep);
    build();
  }
}
/* 一整首歌现在的样子，用来比较改没改过 */
const lookOf = P => JSON.stringify([LOOK_KEYS.map(k => P[k]), P.lines.map(x => [...LINE_KEYS, 'ink'].map(k => x[k] ?? null))]);
/* 一句歌词最好看的那一刻：字都出来了，还没退场，也还没开始换段转场 */
function goodAt(s) {
  const q = show[show.indexOf(s) + 1],
    cut = q && q.sec !== s.sec ? Math.min(cutAt(s, q).a, q.cho ? q.t - 0.7 : 1e9) - 0.05 : 1e9;
  return Math.max(s.t, Math.min(s.end - 0.16, lastOf(s.W).t + 1.3, Math.max(cut, lastOf(s.W).t + 0.1)));
}
