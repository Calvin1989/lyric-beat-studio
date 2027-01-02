/* 做好的图放在这里：贴纸、字、纸片、远景，做一次很费时间，之后只是贴上去，镜头走到哪儿都不用现做。
   按占多少地方算，放不下了先扔最久没用的。手机内存小，少放一点 */
const ROOM = /Mobi|Android/.test(globalThis.navigator?.userAgent || '') ? 0.4 : 1;
const pools = [];
/* max 最多放多少百万像素 */
function poolOf(max) {
  const M = new Map(),
    P = {
      full: 0,
      area: 0,
      get(k) {
        const v = M.get(k);
        if (!v) return null;
        M.delete(k);
        M.set(k, v);
        return v.v;
      },
      put(k, v, area) {
        M.set(k, { v, area });
        P.area += area;
        for (const [q, o] of M) {
          if (P.area <= max * ROOM * 1e6 || q === k) break;
          M.delete(q);
          P.area -= o.area;
          P.full++;
        }
      },
      clear() {
        M.clear();
        P.area = 0;
      }
    };
  pools.push(P);
  return P;
}
/* 有现成的就用，没有就用 fn 做一份。fn 返回做好的东西，area 算它占多大。
   提前备料时（pen.warm）只做到规定的时间，没做完的下次接着做，这次先空着 */
function make_(pool, key, fn, area) {
  const had = pool.get(key);
  if (had) return had;
  if (pen.warm) {
    /* 每次至少做成一样，不然慢的电脑上永远做不完 */
    if (pen.warm.made && performance.now() > pen.warm.end) {
      pen.warm.left = true;
      return null;
    }
    pen.warm.made = true;
  }
  const v = fn();
  pool.put(key, v, area(v));
  return v;
}
const areaOf = c => c.width * c.height;
/* 带影子、带纸纹的形状，画一次存成图，中心贴在 (0,0)。w h 有多大，draw 照原来的画法画 */
const shapes = poolOf(60);
function sprite(key, w, h, draw) {
  const pad = Math.ceil(Math.min(cv.width, cv.height) * 0.05),
    c = make_(
      shapes,
      [key, skinNow().n, Math.round(w), Math.round(h), Math.min(cv.width, cv.height)].join('|'),
      () => {
        const [a, x] = sheetOf(Math.ceil(w + pad * 2), Math.ceil(h + pad * 2)),
          old = g;
        x.translate(a.width / 2, a.height / 2);
        g = x;
        try {
          draw();
        } finally {
          g = old;
        }
        return a;
      },
      areaOf
    );
  if (c) g.drawImage(c, -c.width / 2, -c.height / 2);
}
/* 一共挤出去过多少样。还在涨，就说明放不下整首歌，不用再往后做了 */
const spilt = () => pools.reduce((a, p) => a + p.full, 0);
/* 趁没事，把后面要用的先做好。从第 from 站往后看 n 站，做 ms 毫秒就停；返回还有没有剩下的。
   拿一块假的小画布把那几站画一遍，要用什么自然就做出来了，画出来的不要 */
const warmed = { no: -1, full: 0, done: new Set() },
  dryInk = () => (warmed.ink ??= document.createElement('canvas').getContext('2d'));
function warmUp(ms, from, n) {
  const full = spilt(),
    key = [world.no, cv.width, cv.height].join();
  /* 换了歌、换了画幅，或者有东西被挤出去了，重新看一遍 */
  if (warmed.key !== key || warmed.full !== full) Object.assign(warmed, { key, full, done: new Set() });
  const A = world.st,
    end = performance.now() + ms;
  for (let k = 0; k < Math.min(n, A.length); k++) {
    const i = (from + k) % A.length,
      s = A[i];
    if (warmed.done.has(i)) continue;
    const was = { cv, g, box: pen.box, hits: pen.hits, at: pen.at };
    pen.hits = [];
    pen.warm = { end, left: false, dry: true };
    cv = { width: was.cv.width, height: was.cv.height };
    g = dryInk();
    g.save();
    try {
      if (s.kind === 'end' && world.kind === 'road') {
        cv = was.cv;
        g = was.g;
        pen.warm = null;
        const done = snapScroll(1);
        pen.warm = { left: !done };
      } else {
        const C = { x: s.x, y: s.y, z: s.z, i };
        if (world.kind === 'mural') drawWall(C.x, C.y, C.z);
        through(C, () => drawStrip(C, s.t + (s.len || 0)));
      }
    } finally {
      dryInk().restore();
      cv = was.cv;
      g = was.g;
      Object.assign(pen, { box: was.box, hits: was.hits, at: was.at });
    }
    if (!pen.warm.left) warmed.done.add(i);
    pen.warm = null;
    if (performance.now() > end) return true;
  }
  return false;
}
