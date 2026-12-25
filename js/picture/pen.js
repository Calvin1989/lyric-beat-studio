/* 画笔：现在往哪块画布上画，以及画这一帧时各处都要用到的几个值。
   big 副歌放大多少；beat 现在是第几拍、刚过去多久；shade 文字底下要不要垫暗；accent 强调色；box 歌词占了哪一块 */
let cv = document.createElement('canvas'),
  g = cv.getContext('2d', { alpha: false });
const pen = { big: 1, beat: { i: 0, p: 0, x: 0, d: 1 }, shade: 0, accent: ['#ffcf3f', '#2a0f1c'], box: null };
/* mix：这个画面想让字怎么融进来（blend.js）；later：要等前景画完再画的东西；spot：刚画的这句歌词摆在哪 */
Object.assign(pen, { mix: null, later: null, spot: null });
/* rim：这一遍只画描边；clear：背景透明，只画字；bare：不画水印这些（做封面时） */
Object.assign(pen, { rim: null, clear: false, bare: false });
/* 只接管视频画布这一个对象的颜色设置，让整套配色（theme.js）有机会换掉它 */
const swapColor = { fn: v => v };
function hookTint(ctx) {
  for (const k of ['fillStyle', 'strokeStyle']) {
    const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k);
    Object.defineProperty(ctx, k, {
      configurable: true,
      get() {
        return d.get.call(ctx);
      },
      set(v) {
        d.set.call(ctx, typeof v === 'string' ? swapColor.fn(v) : v);
      }
    });
  }
  return ctx;
}
hookTint(g);
/* 临时换一块小画布来画（缩略图用）。画完画布和画笔都恢复原样，不影响预览 */
function onCanvas(c, fn, beat) {
  const a = cv,
    b = g,
    old = { ...pen };
  cv = c;
  g = c.ctx || (c.ctx = hookTint(c.getContext('2d', { alpha: false })));
  if (beat) Object.assign(pen, { beat, big: 1 });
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
function sizeCanvas(v, c = cv) {
  [c.width, c.height] = SIZES[v] || SIZES.h;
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
/* 不受整套配色影响，原样涂满一种颜色（黑底、绿幕用） */
function flood(col) {
  const f = swapColor.fn;
  swapColor.fn = v => v;
  g.fillStyle = col;
  g.fillRect(0, 0, cv.width, cv.height);
  swapColor.fn = f;
}
/* 透明的一层：先把字单独画在上面，再决定盖在什么后面、怎么被光照到、怎么映进水里。
   坐标和正在画的画布一致。同样大小的层反复用，不会越开越多 */
const sheets = new Map();
function onSheet(i, fn) {
  const a = cv,
    b = g,
    T = b.getTransform(),
    id = i + '|' + a.width + '|' + a.height;
  let s = sheets.get(id);
  if (!s) {
    const c = document.createElement('canvas');
    c.width = a.width;
    c.height = a.height;
    s = { c, x: hookTint(c.getContext('2d')) };
    if (sheets.size > 11) sheets.delete(sheets.keys().next().value);
    sheets.set(id, s);
  }
  const x = s.x,
    base = pen.base;
  pen.base = i === 'ink' ? { cv: a, g: b } : null;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
  x.clearRect(0, 0, a.width, a.height);
  x.save();
  x.setTransform(T);
  cv = s.c;
  g = x;
  try {
    fn();
  } finally {
    x.restore();
    cv = a;
    g = b;
    pen.base = base;
  }
  return s.c;
}
/* 字单独画在一层上时，有些东西（下雨）不该跟着字走，要直接画到下面的画面上 */
function onBase(fn) {
  const a = cv,
    b = g;
  if (pen.base) ({ cv, g } = pen.base);
  try {
    fn();
  } finally {
    cv = a;
    g = b;
  }
}
/* 把一层盖到画面上 */
function lay(c, alpha = 1, op) {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha *= alpha;
  if (op) g.globalCompositeOperation = op;
  g.drawImage(c, 0, 0);
  g.restore();
}
/* 画一个圆 */
const disc = (x, y, r) => {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, 7);
  g.fill();
};
/* 把一层缩小 k 倍，再糊几遍，放大回去就是柔的，比画布自带的模糊快得多。返回那块小画布 */
const casts = new Map();
function shrunk(c, k, times) {
  const w = Math.ceil(cv.width / k),
    h = Math.ceil(cv.height / k),
    id = w + '|' + h;
  let t = casts.get(id);
  if (!t) {
    if (casts.size > 9) casts.delete(casts.keys().next().value);
    t = document.createElement('canvas');
    t.width = w;
    t.height = h;
    casts.set(id, t);
  }
  const q = t.getContext('2d');
  q.globalCompositeOperation = 'copy';
  q.imageSmoothingQuality = 'medium';
  q.drawImage(c, 0, 0, w, h);
  q.globalCompositeOperation = 'source-over';
  q.globalAlpha = 0.5;
  for (let n = 0; n < times; n++)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ])
      q.drawImage(t, a, b);
  q.globalAlpha = 1;
  return t;
}
/* 把背景糊掉，字才跳得出来。v 从 0 到 1，越大越糊 */
function blurred(v, draw) {
  if (!v) {
    draw();
    return;
  }
  const t = shrunk(onSheet('blur', draw), 1.5 + v * 12, 3);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingQuality = 'high';
  g.drawImage(t, 0, 0, cv.width, cv.height);
  g.restore();
}
/* 一层的影子或光：只取形状，染成一种颜色，挪一点位置盖上去 */
function castInk(c, col, blur, x, y, alpha = 1) {
  const k = blur < 4 ? 1 : clamp(blur / 3.2, 2, 18),
    t = shrunk(c, k, k > 3 ? 1 : 0),
    q = t.getContext('2d');
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = swapColor.fn(col);
  q.fillRect(0, 0, t.width, t.height);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha *= alpha;
  g.imageSmoothingQuality = 'medium';
  g.drawImage(t, x, y, cv.width, cv.height);
  g.restore();
}
