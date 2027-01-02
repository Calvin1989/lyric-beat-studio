/* 在预览上直接拖歌词：拖动移动位置，拖右下角改大小；只点一下是播放，连点两下是改字。
   拼贴里拖的是选中的这一句；字幕、滚动、KTV 整首共用一个位置，一起拖 */
let grab = null,
  tapT = 0; /* 点了一下，等一小会儿看是不是连点两下 */
const touchy = matchMedia('(hover:none)'),
  posLines = () => (!inPic() ? S.lines : picks().map(i => S.lines[i]));
/* 画布在页面上的实际位置（四周可能有留黑） */
function cvRect() {
  const w = cv.offsetWidth,
    h = cv.offsetHeight,
    k = Math.min(w / cv.width, h / cv.height);
  return { k, x: cv.offsetLeft + (w - cv.width * k) / 2, y: cv.offsetTop + (h - cv.height * k) / 2 };
}
function showBox() {
  const b = $('tbox'),
    on = !!(
      buf &&
      !playing &&
      !tap &&
      !busy &&
      !working &&
      !picking &&
      pen.box &&
      onEdit() &&
      (side === 'line' || !touchy.matches) &&
      sel >= 0 &&
      pen.box.i === sel
    ),
    own = on && posOf({ i: sel }) !== HOLD;
  b.hidden = !on;
  $('tbar').hidden = !on;
  if (!on) return;
  $('tAll').textContent = !inPic() ? '拖动整首歌词' : many() ? `拖动这 ${picks().length} 句` : '拖动这一句';
  $('treset').hidden = !own;
  const r = cvRect(),
    t = pen.box,
    pad_ = 10;
  b.style.left = r.x + t.x * r.k - pad_ + 'px';
  b.style.top = r.y + t.y * r.k - pad_ + 'px';
  b.style.width = t.w * r.k + pad_ * 2 + 'px';
  b.style.height = t.h * r.k + pad_ * 2 + 'px';
}
bus.on('paint play select picks step side', showBox);
function setPos(p) {
  const k = rk(),
    plain = Math.abs(p.x) < 1e-4 && Math.abs(p.y) < 1e-4 && Math.abs(p.s - 1) < 1e-3;
  for (const x of posLines()) {
    const o = { ...(x.pos || {}) };
    if (plain) delete o[k];
    else o[k] = { ...p };
    if (Object.keys(o).length) x.pos = o;
    else delete x.pos;
  }
  paint();
}
$('tbox').onpointerdown = e => {
  if (e.button) return;
  e.preventDefault();
  const t = pen.box;
  $('tbox').setPointerCapture(e.pointerId);
  grab = { x: e.clientX, y: e.clientY, p: { ...posOf({ i: sel }) }, size: e.target.id === 'tgrip', t, r: cvRect(), moved: false };
  setHeld('text');
};
$('tbox').onpointermove = e => {
  if (!grab) return;
  const G = grab,
    W = cv.width,
    H = cv.height,
    dx = (e.clientX - G.x) / G.r.k,
    dy = (e.clientY - G.y) / G.r.k;
  if (!G.moved && Math.hypot(dx, dy) * G.r.k < 3) return;
  G.moved = true;
  if (G.size) {
    const a = Math.max(20, G.t.x + G.t.w - G.t.cx),
      b = Math.max(20, G.t.y + G.t.h - G.t.cy),
      f = (a * (a + dx) + b * (b + dy)) / (a * a + b * b);
    setPos({ ...G.p, s: clamp(G.p.s * f, 0.3, 2.5) });
    return;
  }
  let mx = G.t.x + G.t.w / 2 + dx,
    my = G.t.y + G.t.h / 2 + dy;
  const near_ = 14 / G.r.k;
  let gx = false,
    gy = false;
  if (!e.altKey) {
    if (Math.abs(mx - W / 2) < near_) {
      mx = W / 2;
      gx = true;
    }
    if (Math.abs(my - H / 2) < near_) {
      my = H / 2;
      gy = true;
    }
  }
  mx = clamp(mx, W * 0.04, W * 0.96);
  my = clamp(my, H * 0.04, H * 0.96);
  $('stage').dataset.guide = (gx ? 'x' : '') + (gy ? 'y' : '');
  const r = G.r;
  $('gx').style.left = r.x + (W * r.k) / 2 + 'px';
  $('gy').style.top = r.y + (H * r.k) / 2 + 'px';
  setPos({ ...G.p, x: G.p.x + (mx - G.t.x - G.t.w / 2) / W, y: G.p.y + (my - G.t.y - G.t.h / 2) / H });
};
$('tbox').onpointerup = $('tbox').onpointercancel = e => {
  const m = grab && grab.moved,
    tapped = grab && !m && !grab.size && e.type === 'pointerup';
  grab = null;
  setHeld('');
  $('stage').dataset.guide = '';
  if (m) {
    commit();
    paint();
  } else if (tapped && picTap(e)) return;
  else if (tapped && S.plain) openLine(sel);
  else if (tapped && tapT) {
    clearTimeout(tapT);
    tapT = 0;
    editNow();
  } else if (tapped)
    tapT = setTimeout(() => {
      tapT = 0;
      $('play').click();
    }, 260);
};
$('treset').onclick = () => {
  setPos(HOLD);
  commit();
};
$('tbox').onkeydown = e => {
  const d = arrowOf(e);
  if (!d) return;
  e.preventDefault();
  e.stopPropagation();
  const p = posOf({ i: sel }),
    n = e.shiftKey ? 0.02 : 0.004;
  setPos({ ...p, x: clamp(p.x + d[0] * n, -0.9, 0.9), y: clamp(p.y + d[1] * n, -0.9, 0.9) });
  commit(true);
};
