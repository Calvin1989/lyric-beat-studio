/* 画笔：现在往哪块画布上画，以及画这一帧时各处都要用到的几个值 */
let cv = document.createElement('canvas'),
  g = cv.getContext('2d', { alpha: false });
/* beat 现在是第几拍、刚过去多久；box 正在唱的这句占了哪一块，拖动框用；hits 每张照片在画面上占了哪一块，点照片用；at 停在长卷的第几站；
   bare 不画跟着走的那一样，hush 不写正在唱的这一句（都是做封面时用）；flat 远近不错开，整幅铺开时用；mode 字怎么放，拼画报时用，空着就照 S.mode；
   peek 正在一份抄出来的项目上画小图；far 镜头站远了看，东西缩到几成；warm 正在提前备料，见 pool.js */
const pen = { beat: { i: 0, p: 0, x: 0, d: 1 }, box: null, hits: [], at: null, bare: false, hush: false, flat: 0, mode: null, peek: false, far: 1, warm: null };
/* 字怎么放。none 是一个字都不写，画按没有字的版面摆 */
const modeNow = () => pen.mode ?? S.mode;
/* 记下第 i 句的一张照片画在哪儿，正中在 x y。slot 是那一句的第几样，'swap' 是顶替了字的，'hero' 是跟着走的主角 */
function noteHit(i, slot, x, y, w, h) {
  if (pen.warm || pen.peek) return;
  const m = g.getTransform(),
    k = Math.hypot(m.a, m.b);
  pen.hits.push({ i, slot, x: m.a * x + m.c * y + m.e - (w * k) / 2, y: m.b * x + m.d * y + m.f - (h * k) / 2, w: w * k, h: h * k });
}
/* 临时换一块小画布来画（缩略图用）。画完画布和画笔都恢复原样，不影响预览 */
function onCanvas(c, fn, beat) {
  const a = cv,
    b = g,
    old = { ...pen };
  cv = c;
  g = c.ctx || (c.ctx = c.getContext('2d', { alpha: false }));
  if (beat) pen.beat = beat;
  try {
    fn();
  } finally {
    cv = a;
    g = b;
    Object.assign(pen, old);
  }
}
/* 画面尺寸。想加一种画幅，在这里加一行，再到 ui/ratio.js 的 RATIOS 加一行名字 */
const SIZES = { h: [1920, 1080], v: [1080, 1920], p: [1080, 1440], s: [1080, 1080] };
/* 预览画多细。手机屏幕小、又慢，预览少画一半多的点；导出和拼画报时换回原大 */
let fine = ROOM === 1;
function sizeCanvas(v, c = cv) {
  const k = c === cv && !fine ? 2 / 3 : 1;
  [c.width, c.height] = (SIZES[v] || SIZES.h).map(n => n * k);
}
function fullSize(on) {
  if (ROOM === 1 || fine === on) return;
  fine = on;
  sizeCanvas(S.ratio);
  cache.clear();
  paint();
}
/* 把画好的大图 a 缩进 c，高 h，宽按比例 */
function shrinkTo(c, a, h) {
  c.height = h;
  c.width = Math.round((h * a.width) / a.height);
  c.getContext('2d').drawImage(a, 0, 0, c.width, c.height);
}
/* 现在画的是哪种画幅。缩略图的大小不一样，所以按长宽比认 */
const shapeOf = () => {
  const k = cv.width / cv.height;
  return k > 1.05 ? 'h' : k > 0.95 ? 's' : k > 0.65 ? 'p' : 'v';
};
/* 另开一层透明的来画，画完再盖上去。同样大小的层反复用，不会越开越多 */
const sheets = new Map();
function onSheet(i, fn) {
  /* 提前备料时画出来的不要，不用真开一层 */
  if (pen.warm?.dry) {
    fn();
    return dryInk().canvas;
  }
  const a = cv,
    b = g,
    id = i + '|' + a.width + '|' + a.height;
  let c = sheets.get(id);
  if (!c) {
    c = document.createElement('canvas');
    c.width = a.width;
    c.height = a.height;
    if (sheets.size > 5) sheets.delete(sheets.keys().next().value);
    sheets.set(id, c);
  }
  cv = c;
  g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.save();
  try {
    fn();
  } finally {
    g.restore();
    cv = a;
    g = b;
  }
  return c;
}
/* 画一个圆 */
const disc = (x, y, r) => {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, 7);
  g.fill();
};
