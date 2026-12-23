/* 歌词的位置和大小。横屏和竖屏各记各的 */
const HOLD = { x: 0, y: 0, s: 1 },
  rk = () => (cv.width > cv.height ? 'h' : 'v');
const posOf = L => {
  const x = L && S.lines[L.i];
  return (x && x.pos && x.pos[rk()]) || HOLD;
};
/* 画歌词时调用：按这一句的位置和大小变换画布，同时记下文字占的范围，供拖动框使用 */
function withPos(L, cx, cy, box_, fn) {
  const p = posOf(L),
    W = cv.width,
    H = cv.height;
  pen.box = {
    i: L.i,
    x: cx + p.x * W + box_.x * p.s,
    y: cy + p.y * H + box_.y * p.s,
    w: box_.w * p.s,
    h: box_.h * p.s,
    cx: cx + p.x * W,
    cy: cy + p.y * H
  };
  if (p === HOLD) return fn();
  g.save();
  g.translate(cx + p.x * W, cy + p.y * H);
  g.scale(p.s, p.s);
  g.translate(-cx, -cy);
  fn();
  g.restore();
}
