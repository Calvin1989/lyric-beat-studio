/* 停下来时，画面上的照片和字都能直接点：鼠标移上去有个框，点一下，右边就是改它的地方 */
let picking = null; /* 正在换哪一张 { i 第几句, slot 第几样，'swap' 是顶替了字的 } */
/* 指着的是什么：照片返回那一张，字返回 { i 第几句, text 真 }。照片四周有空的，往里收一点；叠在一起的取最上面的 */
function hitAt(e) {
  if (!onEdit() || playing || working || busy || tap || grab) return null;
  const r = cvRect(),
    o = $('stage').getBoundingClientRect(),
    x = (e.clientX - o.left - r.x) / r.k,
    y = (e.clientY - o.top - r.y) / r.k,
    b = pen.box;
  return (
    pen.hits.findLast(h => x > h.x + h.w * 0.08 && x < h.x + h.w * 0.92 && y > h.y + h.h * 0.06 && y < h.y + h.h * 0.94 && h.w < cv.width * 0.9) ||
    (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h ? { x: b.x, y: b.y, w: b.w, h: b.h, i: b.i, text: true } : null)
  );
}
function hitFrame(h) {
  const b = $('pbox');
  b.hidden = !h;
  $('stage').classList.toggle('onpic', !!h);
  if (!h) return;
  b.firstChild.textContent = h.text ? '改字' : '换图';
  const r = cvRect(),
    /* 露在画面外面的不画框 */
    x0 = Math.max(0, h.x),
    y0 = Math.max(0, h.y),
    x1 = Math.min(cv.width, h.x + h.w),
    y1 = Math.min(cv.height, h.y + h.h);
  b.style.left = r.x + x0 * r.k + 'px';
  b.style.top = r.y + y0 * r.k + 'px';
  b.style.width = (x1 - x0) * r.k + 'px';
  b.style.height = (y1 - y0) * r.k + 'px';
  /* 图太小，字写在框外面，不挡着它 */
  b.classList.toggle('tiny', (y1 - y0) * r.k < 70 || (x1 - x0) * r.k < 80);
}
/* 正在换的那张一直框着 */
const picHeld = () => picking && !playing && pen.hits.findLast(h => h.i === picking.i && h.slot === picking.slot),
  /* 字已经选中、四周有了能拖的框，就不再画一层 */
  hover = h => (h && h.text && !$('tbox').hidden ? null : h);
$('stage').onpointermove = e => e.pointerType === 'mouse' && hitFrame(hover(hitAt(e)) || picHeld());
$('stage').onpointerleave = () => hitFrame(picHeld());
bus.on('paint play step side', () => hitFrame(onEdit() ? picHeld() : null));
/* 点到照片就去换，点到字就去改，返回真；都没点到返回假，让别的去处理 */
function tapHit(e) {
  const h = hitAt(e);
  if (!h) return false;
  if (h.text) {
    pickEnd();
    openLine(h.i);
    return true;
  }
  if (h.slot === 'hero') {
    pickEnd();
    seeLead();
    return true;
  }
  /* 先选中这一句，画面停在原地 */
  select(h.i, false);
  picking = { i: h.i, slot: h.slot };
  const a = h.slot === 'swap' ? actOf(spotOf()) : null;
  picK = a ? 0 : h.slot;
  glyph = a && { w: a.w, at: a.at, n: a.n, ch: [...live_().W[a.w].w].slice(a.at, a.at + a.n).join('') };
  $('picQ').value = '';
  setLine(true);
  picShow(true);
  seePic();
  paint();
  return true;
}
/* 不换了：选了别的句子、关了右边，或者点了字 */
function pickEnd() {
  if (!picking) return;
  picking = null;
  picK = 0;
  picShow(false);
  picForm();
  paint();
}
bus.on('select', i => picking && picking.i !== i && pickEnd());
bus.on('step side edited', () => picking && !(onEdit() && lineOn && S.lines[picking.i]) && pickEnd());
