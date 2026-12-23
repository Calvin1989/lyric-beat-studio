/* 看一眼别的样子：在一份抄出来的项目上换好，画一帧，再把原来的排回去。原来的项目一点不动 */
const twin = P => ({ ...P, lines: P.lines.map(x => ({ ...x })) });
function peek(change, c, at) {
  const keep = S;
  setState(twin(keep));
  try {
    change(S);
    build();
    const s = show[at];
    if (s) onCanvas(c, () => frame(goodAt(s)));
  } finally {
    setState(keep);
    build();
  }
}
/* 一句歌词最好看的那一刻：字都出来了，还没退场，也还没开始换段转场 */
function goodAt(s) {
  const q = show[show.indexOf(s) + 1],
    cut = q && q.sec !== s.sec ? Math.min(cutAt(s, q).a, q.cho ? q.t - 0.7 : 1e9) - 0.05 : 1e9;
  return Math.max(s.t, Math.min(s.end - 0.16, lastOf(s.W).t + 1.3, Math.max(cut, lastOf(s.W).t + 0.1)));
}
