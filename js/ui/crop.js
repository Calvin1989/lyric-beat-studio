/* 开着“我的素材”、停下来的时候，在预览上直接拖照片，选露出哪一部分。每张各记各的，这一段里一起变。
   只点一下还是播放。这时候歌词的拖动框让开，见 place.js */
let slide_ = null; /* 正在拖 { x, y 从哪里按下, f 按下时的构图, moved } */
/* “胶片滚动”一直在走，没有固定的构图，不能拖 */
const still_ = s => !!s && PANS[panOf(s)].per < 1e8;
/* 现在预览上是哪一张 { s 哪一句, l 它的数据, m 照片, t 第几秒的画面 } */
function picNow() {
  const t = still(now()),
    s = lineAt(t) || show[0],
    m = s && mediaOf(s, t);
  return m && still_(s) ? { s, l: S.lines[s.i], m, t } : null;
}
function showCrop() {
  const on = !!buf && sideOn('photo') && !playing && !tap && !busy && !working && picNow(),
    b = $('pbox');
  b.hidden = $('pbar').hidden = !on;
  if (!on) return;
  $('preset').hidden = !on.l.foc?.[on.m.id] && !on.l.bgy;
  const r = cvRect();
  b.style.left = r.x + 'px';
  b.style.top = r.y + 'px';
  b.style.width = cv.width * r.k + 'px';
  b.style.height = cv.height * r.k + 'px';
}
bus.on('paint play form step side', showCrop);
/* 从没拖过的，从眼前看到的地方开始 */
const cropAt = P => picAt(P.l, P.m, ['beat', 'album'].includes(panOf(P.s)) ? autoAt(idsOf(P.s), turnOf(P.s, P.t)) : undefined);
function setCrop(P, f) {
  for (const x of sameSet(P.l)) setOf(x, 'foc', P.m.id, f);
  paint();
}
/* 照片在这个方向上多出来多少，拖多远就走多远。几乎没有多的，也留一点余地，不会一碰就到头 */
function moveCrop(P, f, dx, dy) {
  const { m } = P,
    k = Math.max(cv.width / m.w, cv.height / m.h) * 1.06,
    go = (v, d, more, len) => clamp(v - d / Math.max(more, len * 0.1));
  setCrop(P, [go(f[0], dx, m.w * k - cv.width, cv.width), go(f[1], dy, m.h * k - cv.height, cv.height)]);
}
$('pbox').onpointerdown = e => {
  const P = picNow();
  if (e.button || !P) return;
  e.preventDefault();
  $('pbox').setPointerCapture(e.pointerId);
  slide_ = { P, x: e.clientX, y: e.clientY, f: cropAt(P), moved: false };
};
$('pbox').onpointermove = e => {
  const D = slide_;
  if (!D) return;
  const dx = e.clientX - D.x,
    dy = e.clientY - D.y;
  if (!D.moved && Math.hypot(dx, dy) < 3) return;
  D.moved = true;
  const { k } = cvRect();
  moveCrop(D.P, D.f, dx / k, dy / k);
};
$('pbox').onpointerup = $('pbox').onpointercancel = e => {
  const D = slide_;
  slide_ = null;
  if (!D) return;
  if (D.moved) after();
  else if (e.type === 'pointerup') $('play').click();
};
$('pbox').onkeydown = e => {
  const d = arrowOf(e),
    P = d && picNow();
  if (!P) return;
  e.preventDefault();
  e.stopPropagation();
  const n = e.shiftKey ? 80 : 16;
  moveCrop(P, cropAt(P), d[0] * n, d[1] * n);
  commit(true);
};
$('preset').onclick = () => {
  const P = picNow();
  if (!P) return;
  for (const x of sameSet(P.l)) delete x.bgy;
  setCrop(P);
  after();
};
