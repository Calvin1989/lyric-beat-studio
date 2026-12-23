/* 歌词的位置和大小。每种画幅各记各的 */
const HOLD = { x: 0, y: 0, s: 1 },
  /* 一句一屏、滚动、底部字幕，位置也各记各的 */
  rk = () => shapeOf() + ({ roll: '2', left: '2', sub: '3' }[S.mode] || '');
/* 自己定的整体大小。小样里的字不跟着变 */
const sizeUp = L => (L && S.lines[L.i] && !S.mode ? S.ink.s : 1);
const posOf = L => {
  const x = L && S.lines[L.i];
  return (x && x.pos && x.pos[rk()]) || HOLD;
};
/* 画歌词时调用：按这一句的位置和大小变换画布，同时记下文字占的范围，供拖动框使用 */
function withPos(L, cx, cy, box_, fn, up = sizeUp(L)) {
  const p = posOf(L),
    W = cv.width,
    H = cv.height;
  let k = p.s * up,
    X = cx + p.x * W,
    Y = cy + p.y * H;
  if (up > 1) {
    /* 字放大后可能顶出画面，缩回来一点、挪进来一点 */
    k = Math.min(k, Math.max(p.s, (H * 0.94) / box_.h), Math.max(p.s, (W * 0.96) / box_.w));
    if (box_.h * k <= H * 0.94) Y = clamp(Y, H * 0.03 - box_.y * k, H * 0.97 - (box_.y + box_.h) * k);
  }
  pen.box = { i: L.i, x: X + box_.x * k, y: Y + box_.y * k, w: box_.w * k, h: box_.h * k, cx: X, cy: Y };
  if (p === HOLD && k === 1 && Y === cy) return fn();
  g.save();
  g.translate(X, Y);
  g.scale(k, k);
  g.translate(-cx, -cy);
  fn();
  g.restore();
}
