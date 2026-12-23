/* 红印章。字用白文，一到四个字排成方印 */
const sealText = () => {
  const s = (S.seal || S.ttl || '').match(/[\u4e00-\u9fff]/g) || [];
  return s.length ? s.slice(0, 4) : ['听', '歌'];
};
/* 印泥盖出来的方块：边不齐，带一点漏墨 */
function sealBlock(w, h, seed, col = '#c2272d') {
  g.fillStyle = col;
  g.beginPath();
  const n = 9,
    e = Math.min(w, h) * 0.03,
    P = [];
  for (let i = 0; i < n; i++) P.push([-w / 2 + (w * i) / n, -h / 2]);
  for (let i = 0; i < n; i++) P.push([w / 2, -h / 2 + (h * i) / n]);
  for (let i = 0; i < n; i++) P.push([w / 2 - (w * i) / n, h / 2]);
  for (let i = 0; i < n; i++) P.push([-w / 2, h / 2 - (h * i) / n]);
  P.forEach((p, i) => g.lineTo(p[0] + (rnd(seed + i) - 0.5) * e, p[1] + (rnd(seed + i + 50) - 0.5) * e));
  g.closePath();
  g.fill();
}
function sealSpecks(w, h, seed, col) {
  g.fillStyle = col;
  g.globalAlpha *= 0.5;
  for (let i = 0; i < 16; i++)
    disc((rnd(seed + i * 3) - 0.5) * w * 0.94, (rnd(seed + i * 5 + 1) - 0.5) * h * 0.94, w * 0.012 * rnd(seed + i));
}
const sealChar = (ch, z, col) => {
  const H = hanOf(ch);
  if (H) writeHan(H, z, col, 1);
  else {
    g.font = trFont(z);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = col;
    g.fillText(ch, 0, 0);
  }
};
/* 落款：a 是盖下去多少秒，r 是印章边长的一半 */
function signSeal(x, y, r, a) {
  if (a < 0) return;
  const C = sealText(),
    n = C.length,
    k = clamp(a / 0.13),
    s = 1.7 - 0.7 * k * k,
    two = n > 2,
    w = two ? r * 2 : r * 1.16,
    h = n === 1 ? r * 1.16 : r * 2,
    z = two ? r * 0.92 : r * 0.94;
  g.save();
  g.translate(x, y);
  g.rotate(-0.05);
  g.scale(s, s);
  g.globalAlpha *= 0.94 * k;
  sealBlock(w, h, 7);
  C.forEach((ch, i) => {
    g.save();
    /* 从右往左、从上往下读 */
    if (two) g.translate((i < 2 ? 0.5 : -0.5) * r * 0.94, n === 3 && i === 2 ? 0 : (i % 2 ? 0.5 : -0.5) * r * 0.94);
    else if (n === 2) g.translate(0, (i ? 0.5 : -0.5) * r * 0.94);
    sealChar(ch, z, '#fbf3e4');
    g.restore();
  });
  sealSpecks(w, h, 3, '#fbf3e4');
  g.restore();
}
