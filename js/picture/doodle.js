/* 手绘线条：像拿白色的油漆笔在拼好的画上随手画的。唱到重点词时一笔一笔画出来，画完就留在那儿。
   DOODLES 是小图案，点写在 -1 到 1 的方框里，一个数组是一笔；前面带 ~ 的名字不用写点，在 drawMarks 里另画：
   ~under 在字底下划线，~ticks 绕着主角的放射短线，~ring 圈住主角 */
const DOODLES = {
  star: [[[-0.58, 0.85], [0, -0.95], [0.6, 0.85], [-0.95, -0.25], [0.95, -0.28], [-0.62, 0.88]]],
  heart: [[[0, 0.9], [-0.75, 0.2], [-0.95, -0.35], [-0.6, -0.8], [-0.2, -0.7], [0.02, -0.3], [0.25, -0.72], [0.65, -0.78], [0.95, -0.3], [0.7, 0.25], [0.02, 0.92]]],
  spiral: [Array.from({ length: 30 }, (_, i) => [Math.cos(i * 0.62) * (i / 30), Math.sin(i * 0.62) * (i / 30)])],
  bolt: [[[0.25, -1], [-0.5, 0.1], [0.12, 0.02], [-0.3, 1], [0.58, -0.22], [-0.05, -0.12], [0.28, -1]]],
  cross: [[[-0.8, -0.8], [0.8, 0.85]], [[0.82, -0.8], [-0.8, 0.8]]],
  note: [[[-0.3, 0.68], [-0.62, 0.55], [-0.85, 0.78], [-0.5, 0.98], [-0.28, 0.72], [-0.2, -0.75], [0.72, -0.95], [0.66, 0.46], [0.36, 0.34], [0.12, 0.58], [0.44, 0.78], [0.66, 0.5]]],
  smile: [Array.from({ length: 17 }, (_, i) => [Math.cos(i * 0.4) * 0.95, Math.sin(i * 0.4) * 0.95]), [[-0.32, -0.4], [-0.3, -0.12]], [[0.3, -0.42], [0.32, -0.12]], [[-0.5, 0.2], [-0.2, 0.52], [0.2, 0.52], [0.52, 0.18]]],
  flower: [Array.from({ length: 41 }, (_, i) => [Math.cos(i * 0.157) * (0.62 + 0.34 * Math.cos(i * 0.785)), Math.sin(i * 0.157) * (0.62 + 0.34 * Math.cos(i * 0.785))]), [[0.16, 0], [0, 0.16], [-0.16, 0], [0, -0.16], [0.17, 0.02]]],
  snow: [0, 1, 2].map(k => [[Math.cos(k * 1.047), Math.sin(k * 1.047)], [-Math.cos(k * 1.047), -Math.sin(k * 1.047)]]),
  sun: [Array.from({ length: 13 }, (_, i) => [Math.cos(i * 0.53) * 0.46, Math.sin(i * 0.53) * 0.46]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => [[Math.cos(k * 0.785) * 0.68, Math.sin(k * 0.785) * 0.68], [Math.cos(k * 0.785), Math.sin(k * 0.785)]])],
  wave: [[-0.35, 0.15, 0.65].map((_, k) => k).flatMap(k => [[-1 + k * 0.66, 0.1], [-0.84 + k * 0.66, -0.4], [-0.6 + k * 0.66, -0.3], [-0.55 + k * 0.66, 0.05]]), [[-0.8, 0.55], [-0.45, 0.35], [-0.1, 0.6], [0.25, 0.38], [0.6, 0.6], [0.95, 0.4]]],
  crown: [[[-0.85, 0.7], [-0.95, -0.5], [-0.42, 0.05], [0, -0.85], [0.42, 0.05], [0.95, -0.5], [0.84, 0.7], [-0.87, 0.72]]],
  spark: [[[0, -1], [0.14, -0.16], [1, 0], [0.14, 0.16], [0, 1], [-0.14, 0.16], [-1, 0], [-0.14, -0.16], [0, -1]]],
  moon: [[[0.35, -0.9], [-0.45, -0.7], [-0.8, 0], [-0.45, 0.7], [0.4, 0.9], [-0.05, 0.45], [-0.15, 0], [0, -0.5], [0.36, -0.9]]],
  arrow: [[[-0.95, -0.7], [-0.5, -0.2], [0.05, -0.35], [-0.05, -0.72], [-0.38, -0.5], [-0.1, 0.25], [0.8, 0.62]], [[0.38, 0.82], [0.85, 0.65], [0.62, 0.15]]]
};
/* 尖角的几样不抹圆 */
const SHARP = new Set(['star', 'bolt', 'cross', 'crown', 'snow', 'sun']);
/* 画一笔，p 画到几成。手画的线不会那么直，按 s 歪一点 */
function stroke_(P, k, s, p, sharp) {
  if (p <= 0) return;
  const A = P.map(([x, y], i) => [x * k + (rnd(s + i) - 0.5) * k * 0.09, y * k + (rnd(s + i + 50) - 0.5) * k * 0.09]),
    path = new Path2D();
  let len = 0;
  A.forEach(([x, y], i) => {
    const q = A[i - 1],
      n = A[i + 1];
    if (!i) path.moveTo(x, y);
    else if (sharp || !n) path.lineTo(x, y);
    else path.quadraticCurveTo(x, y, (x + n[0]) / 2, (y + n[1]) / 2);
    if (q) len += Math.hypot(x - q[0], y - q[1]);
  });
  g.setLineDash(p < 1 ? [len * p, len * 2] : []);
  g.stroke(path);
}
/* 几笔连着画，a 开始画了多久，sec 一共画多久 */
function strokes(L, k, s, a, sec, sharp) {
  const n = L.length;
  L.forEach((P, i) => stroke_(P, k, s + i * 9, ease(clamp((a / sec) * n - i)), sharp));
}
/* 笔有多粗、什么颜色。底子亮的用重一点的颜色，暗的用纸的颜色，都要看得清 */
function penOn(s, u, k = 1) {
  const K = skinNow();
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = u * 0.0105 * k;
  g.strokeStyle = (world.kind === 'mural' ? isLight(wallNow()[1]) : s.sc.hour === 'day' && !['down', 'panel'].includes(PLACES[s.sc.pl]?.lie)) ? K.band : K.rim;
  g.shadowColor = 'rgba(20,14,12,.34)';
  g.shadowBlur = u * 0.005;
  g.shadowOffsetY = u * 0.003;
}
/* 给每一句发一样，和底纸一样轮着来；有的句子不画。road 一幕里同一样不连着出 */
function dealMarks(L, sd) {
  const A = styleNow().marks.split(' '),
    deck = [];
  let last = '';
  L.forEach((s, i) => {
    if (deck.every(k => k === last)) deck.push(...A.map((v, k) => [rnd(sd + i * 41 + k * 7), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]));
    last = deck.splice(
      deck.findIndex(k => k !== last),
      1
    )[0];
    if (last !== '-') s.ink = last;
  });
}
/* 一句里最后一个重点词唱出来的时候动笔；没有重点词就等唱到一半 */
const inkAt = s => Math.max(0, ...[...s.mark].map(w => w.t)) || s.t + Math.min(0.9, s.len * 0.3);
/* 画在主角周围的：在主角后面，圈和短线都露在外面 */
function drawHalo(s, q, X, t) {
  const kind = s.ink;
  if (!S.pen || !s.pics[0] || q.gone || actOf(s)?.kind === 'orbit' || !['~ticks', '~ring'].includes(kind)) return;
  const a = s.first ? 9 : t - inkAt(s),
    b = q.H[0],
    W = cv.width,
    H = cv.height,
    u = Math.min(W, H),
    h = Math.min(b.h * H, (b.w * W) / aspectOf(s.pics[0])),
    w = h * aspectOf(s.pics[0]),
    y = b.mid || q.air ? b.y * H : b.y * H - h / 2;
  if (a <= 0) return;
  g.save();
  g.translate(X + b.x * W, y);
  penOn(s, u);
  if (kind === '~ring') {
    g.rotate(-0.12);
    g.scale(1, Math.min(1.25, (h / w) * 1.02));
    strokes([Array.from({ length: 34 }, (_, i) => [Math.cos(i * 0.36 - 2) * (1 + i * 0.004), Math.sin(i * 0.36 - 2) * (1 - i * 0.003)])], w * 0.66, s.seed, a, 0.7);
  } else {
    const n = 13,
      A = Array.from({ length: n }, (_, i) => {
        const v = (i / n) * 6.283 + rnd(s.seed + i) * 0.14,
          k = 0.13 + 0.07 * (i % 2);
        return [
          [Math.cos(v) * (w * 0.56 + u * 0.03), Math.sin(v) * (h * 0.56 + u * 0.03)],
          [Math.cos(v) * (w * 0.56 + u * (0.03 + k * 0.55)), Math.sin(v) * (h * 0.56 + u * (0.03 + k * 0.55))]
        ];
      });
    strokes(A, 1, s.seed, a, 0.45);
  }
  g.restore();
}
/* 画在字底下的线 */
function drawUnder(s, x, y, w, t) {
  if (!S.pen || s.ink !== '~under') return;
  const a = s.first ? 9 : t - inkAt(s),
    u = Math.min(cv.width, cv.height),
    k = w / 2;
  if (a <= 0) return;
  g.save();
  g.translate(x, y + u * 0.018);
  penOn(s, u);
  strokes(
    s.seed % 2
      ? [Array.from({ length: 13 }, (_, i) => [(-1 + i / 6) * 0.96 * k, (i % 2 ? 1 : -1) * u * 0.011])]
      : [
          [
            [-0.94 * k, 0],
            [-0.2 * k, -u * 0.008],
            [0.96 * k, -u * 0.014]
          ],
          [
            [0.8 * k, u * 0.01],
            [-0.1 * k, u * 0.016],
            [-0.6 * k, u * 0.026]
          ]
        ],
    1,
    s.seed,
    a,
    0.5
  );
  g.restore();
}
/* 空着的角上画两三个小图案，一大带一小 */
function drawMarks(s, q, X, t) {
  const L = DOODLES[s.ink];
  if (!S.pen || !L) return;
  const u = Math.min(cv.width, cv.height),
    at = cornersOf(s, q).slice(1, 3),
    a = s.first ? 9 : t - inkAt(s);
  at.forEach(([x, y], i) => {
    const b = a - i * 0.28;
    if (b <= 0) return;
    const r = u * (i ? 0.046 : 0.08);
    g.save();
    g.translate(X + x * (i ? 0.97 : 0.92) * cv.width, (y + 0.05 * (rnd(s.seed + i * 7) - 0.5)) * cv.height);
    g.rotate((rnd(s.seed + i) - 0.5) * 0.5 + jig(s.seed + i, t, 0.05));
    penOn(s, u, i ? 0.8 : 1);
    strokes(L, r, s.seed + i, b, 0.55, SHARP.has(s.ink));
    g.restore();
  });
}
