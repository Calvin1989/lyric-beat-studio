/* 把自己的照片里的主角抠出来。模型只有 4.6 MB，第一次用才下载；照片不离开这台电脑。
   和听歌的模型分开，单独开一个后台线程，两边互不耽误 */
let snipP = null;
function snipper() {
  return (snipP ??= (async () => {
    if (!window.ENGINE) await getScript('engine/runtime.js');
    const had = ENGINE.parts;
    ENGINE.parts = [];
    await getScript('engine/part-5.js');
    await getScript('engine/cut.js');
    const of = n => ENGINE.parts.filter(p => p[0] === n).map(p => p[1]),
      m = { wasm: of('wasm'), cut: of('cut') },
      w = newWorker();
    ENGINE.parts = had;
    await send(w, { type: 'init', tokens: ENGINE.tokens }, []);
    await send(w, { type: 'model', ...m }, []);
    return w;
  })().catch(e => {
    snipP = null;
    throw e;
  }));
}
/* 一块画布按长边缩到 n */
function shrinkCanvas(img, w, h, n) {
  const k = Math.min(1, n / Math.max(w, h)),
    c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
/* 每个点周围 r 格的平均值 */
function boxMean(a, w, h, r) {
  const o = new Float32Array(a.length),
    t = new Float32Array(a.length);
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = -r; x < w; x++) {
      if (x + r < w) s += a[y * w + x + r];
      if (x - r - 1 >= 0) s -= a[y * w + x - r - 1];
      if (x >= 0) t[y * w + x] = s / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1);
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y < h; y++) {
      if (y + r < h) s += t[(y + r) * w + x];
      if (y - r - 1 >= 0) s -= t[(y - r - 1) * w + x];
      if (y >= 0) o[y * w + x] = s / (Math.min(h - 1, y + r) - Math.max(0, y - r) + 1);
    }
  }
  return o;
}
/* 让粗糙的边贴着照片里真正的边走（引导滤波）。p 是粗的蒙版，g_ 是照片的明暗 */
function hugEdge(p, g_, w, h, r, eps) {
  const mul = (a, b) => a.map((v, i) => v * b[i]),
    mg = boxMean(g_, w, h, r),
    mp = boxMean(p, w, h, r),
    gg = boxMean(mul(g_, g_), w, h, r),
    gp = boxMean(mul(g_, p), w, h, r),
    a = new Float32Array(p.length),
    b = new Float32Array(p.length);
  for (let i = 0; i < p.length; i++) {
    a[i] = (gp[i] - mg[i] * mp[i]) / (gg[i] - mg[i] ** 2 + eps);
    b[i] = mp[i] - a[i] * mg[i];
  }
  const ma = boxMean(a, w, h, r),
    mb = boxMean(b, w, h, r);
  return p.map((_, i) => ma[i] * g_[i] + mb[i]);
}
/* 只留大块的，零碎的去掉。就地改 a */
function bigOnly(a, w) {
  const id = new Int32Array(a.length),
    size = [0],
    Q = new Int32Array(a.length);
  for (let i = 0; i < a.length; i++) {
    if (id[i] || a[i] < 0.35) continue;
    const n = size.length;
    let q = 0,
      e = 0;
    Q[e++] = i;
    id[i] = n;
    while (q < e) {
      const c = Q[q++],
        x = c % w;
      for (const d of [x ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w])
        if (d >= 0 && d < a.length && !id[d] && a[d] >= 0.35) {
          id[d] = n;
          Q[e++] = d;
        }
    }
    size.push(e);
  }
  const top = Math.max(...size);
  for (let i = 0; i < a.length; i++) if (!id[i] || size[id[i]] < top * 0.08) a[i] = 0;
}
/* 抠一张。返回 { f 透明底的图片文件, ok 抠出来了没有 }；看不出主角的（风景、满屏的人脸）原样返回 */
async function snipOut(file) {
  const img = await createImageBitmap(file),
    W = await snipper(),
    c = shrinkCanvas(img, img.width, img.height, 1100),
    s = document.createElement('canvas');
  s.width = s.height = 320;
  const q = s.getContext('2d', { willReadFrequently: true });
  q.imageSmoothingQuality = 'high';
  q.drawImage(c, 0, 0, 320, 320);
  const d = q.getImageData(0, 0, 320, 320).data,
    x = new Float32Array(3 * 102400);
  for (let i = 0; i < 102400; i++)
    for (let k = 0; k < 3; k++) x[k * 102400 + i] = (d[i * 4 + k] / 255 - [0.485, 0.456, 0.406][k]) / [0.229, 0.224, 0.225][k];
  const { m } = await send(W, { type: 'cut', x }, [x.buffer]);
  let lo = 1,
    hi = 0;
  for (const v of m) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const M = q.createImageData(320, 320);
  for (let i = 0; i < 102400; i++) {
    const v = ((m[i] - lo) / (hi - lo + 1e-6)) * 255;
    M.data.set([v, v, v, 255], i * 4);
  }
  q.putImageData(M, 0, 0);
  const w = c.width,
    h = c.height,
    X = c.getContext('2d'),
    P = X.getImageData(0, 0, w, h),
    big = document.createElement('canvas');
  big.width = w;
  big.height = h;
  const y = big.getContext('2d', { willReadFrequently: true });
  y.imageSmoothingQuality = 'high';
  y.drawImage(s, 0, 0, w, h);
  const B = y.getImageData(0, 0, w, h).data,
    p = new Float32Array(w * h),
    l = new Float32Array(w * h);
  for (let i = 0; i < p.length; i++) {
    p[i] = B[i * 4] / 255;
    l[i] = (P.data[i * 4] * 0.3 + P.data[i * 4 + 1] * 0.59 + P.data[i * 4 + 2] * 0.11) / 255;
  }
  const a = hugEdge(p, l, w, h, Math.max(3, Math.round(Math.max(w, h) / 130)), 2e-4).map(v => clamp((v - 0.35) / 0.3));
  bigOnly(a, w);
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0,
    n = 0;
  for (let i = 0; i < a.length; i++) {
    P.data[i * 4 + 3] = a[i] * 255;
    if (a[i] < 0.1) continue;
    n++;
    x0 = Math.min(x0, i % w);
    x1 = Math.max(x1, i % w);
    y0 = Math.min(y0, (i / w) | 0);
    y1 = Math.max(y1, (i / w) | 0);
  }
  const part = n / a.length;
  if (hi < 0.5 || part < 0.03 || part > 0.92) return { f: file, ok: false };
  X.putImageData(P, 0, 0);
  const o = document.createElement('canvas');
  o.width = x1 - x0 + 1;
  o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(c, -x0, -y0);
  const f = await new Promise(r => o.toBlob(r, 'image/webp', 0.92));
  return { f: new File([f], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' }), ok: true };
}
