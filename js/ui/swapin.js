/* 成片页上，点画面里的照片就能换掉它：鼠标移上去有个框，点一下，右边换成挑照片的那一栏。点字是去改字 */
let picking = null; /* 正在换哪一张 { i 第几句, slot 第几样，'swap' 是顶替了字的 } */
/* 指着的是哪张照片。照片四周有空的，往里收一点；叠在一起的取最上面的 */
function picAt(e) {
  if (!S.plain || !onEdit() || playing || working || busy || grab) return null;
  const r = cvRect(),
    o = $('stage').getBoundingClientRect(),
    x = (e.clientX - o.left - r.x) / r.k,
    y = (e.clientY - o.top - r.y) / r.k;
  return pen.hits.findLast(h => x > h.x + h.w * 0.08 && x < h.x + h.w * 0.92 && y > h.y + h.h * 0.06 && y < h.y + h.h * 0.94 && h.w < cv.width * 0.9) || null;
}
function picFrame(h) {
  const b = $('pbox');
  b.hidden = !h;
  $('stage').classList.toggle('onpic', !!h);
  if (!h) return;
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
const picHeld = () => picking && !playing && pen.hits.findLast(h => h.i === picking.i && h.slot === picking.slot);
$('stage').onpointermove = e => e.pointerType === 'mouse' && picFrame(picAt(e) || picHeld());
$('stage').onpointerleave = () => picFrame(picHeld());
bus.on('paint play step side', () => picFrame(S.plain && onEdit() ? picHeld() : null));
/* 点到照片就去换，返回真；没点到返回假，让别的去处理 */
function picTap(e) {
  const h = picAt(e);
  if (!h) return false;
  picking = { i: h.i, slot: h.slot };
  /* 先选中这一句，画面停在原地 */
  select(h.i, false);
  const a = h.slot === 'swap' ? actOf(spotOf()) : null;
  picK = a ? 0 : h.slot;
  glyph = a && { w: a.w, at: a.at, n: a.n, ch: [...live_().W[a.w].w].slice(a.at, a.at + a.n).join('') };
  $('picQ').value = '';
  pickingForm();
  picShow(true);
  picForm();
  picFrame(h);
  $('done').scrollTop = 0;
  return true;
}
/* 挑照片的那一份，成片页在换照片时搬过来，别的时候在编辑器右边 */
function pickingForm() {
  if (picking && !(S.plain && onEdit() && S.lines[picking.i])) picking = null;
  const on = !!picking;
  $('done').classList.toggle('picking', on);
  if (on) {
    $('doneP').append($('picD'));
    $('picD').open = true;
    $('donePT').textContent = picking.slot === 'swap' ? '换掉这个字上的图' : '换掉这张照片';
    $('donePL').textContent = S.lines[picking.i].text;
  } else if ($('picD').parentNode === $('doneP')) {
    $('atD').before($('picD'));
    picK = 0;
    picShow(false);
    picForm();
  }
}
bus.on('step side edited', pickingForm);
$('donePX').onclick = () => {
  picking = null;
  pickingForm();
  picFrame(null);
};
