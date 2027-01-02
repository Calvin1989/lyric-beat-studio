/* 时间轴上“画面”那一行：一幕一块，写着在哪儿唱。点一下去换地方 */
const sceneEnd = i => world.sc[i + 1]?.t ?? (show.length ? lastOf(show).end : 0);
function drawShots(a, b) {
  world.sc.forEach((c, i) => {
    const z1 = sceneEnd(i);
    if (z1 < a || c.t > b) return;
    const x = X(c.t),
      z = Math.max(3, X(z1) - x - 1.5),
      m = MEDIA[c.pl];
    c2.fillStyle = skin.pc;
    c2.beginPath();
    c2.roundRect(x, PY, z, PH, 5);
    c2.fill();
    if (z < 30) return;
    c2.save();
    c2.clip();
    c2.fillStyle = skin.pct;
    c2.fillText(m ? m.name.replace(/\.[^.]+$/, '') : placeInfo(c.pl).n, Math.max(x, 0) + 9, PY + PH / 2 + 0.5);
    c2.restore();
  });
}
/* 鼠标底下是哪一幕，返回那一幕的第一句 */
function hitShot(x) {
  const t = T(x),
    i = world.sc.findLastIndex(c => c.t <= t);
  return i >= 0 && t < sceneEnd(i) ? { k: 'pic', s: show.find(s => s.t >= world.sc[i].t) } : null;
}
