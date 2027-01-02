/* frame(t) 画出第 t 秒的一帧，预览和导出用的是同一个函数 */
/* 快放完的最后一秒画面变黑，黑了几成 */
const fadeAt = t => (lastOf(GAPS)?.kind === 'out' ? clamp(1 - (dur - t)) : 0);
function frame(t) {
  pen.beat = beatAt(t);
  pen.box = pen.at = null;
  pen.hits = [];
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  if (show.length) collage(t);
  else blankPage();
  const k = fadeAt(t);
  if (!k) return;
  g.globalAlpha = k;
  g.fillStyle = '#000000';
  g.fillRect(0, 0, cv.width, cv.height);
  g.globalAlpha = 1;
}
/* 还没有歌词时，先给一片草坪 */
function blankPage() {
  const keep = world,
    c = { pl: 'lawn', hour: 'day', seed: 1, pal: 1, x0: -9, xa: 0, xb: 0 };
  world = { ...keep, kind: 'road', sc: [c], land: [c] };
  drawLand(0, 0, 0);
  drawTitle({ seed: 3, sc: c }, cv.width / 2, 9);
  world = keep;
  bindAll();
}
