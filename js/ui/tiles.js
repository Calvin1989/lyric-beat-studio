/* 动画和背景的小样：用真正的绘制函数画，看到什么就是什么。平时是一张定住的画，鼠标指上去、或者用键盘走到才动。只画露出来的 */
const tiles = new Map(),
  seen_ = new IntersectionObserver(
    E => {
      for (const e of E) {
        const T = tiles.get(e.target);
        if (T) T.on = e.isIntersecting;
      }
    },
    { root: $('look'), rootMargin: '60px' }
  );
function tile(parent, id, name, draw, pick_) {
  const b = mk('button', 'tile'),
    c = mk('canvas');
  c.width = 288;
  c.height = 162;
  b.dataset.v = id;
  b.append(c, mk('span', '', name));
  b.onclick = pick_;
  parent.append(b);
  const T = { c, draw, on: false, key: null, hot: 0 /* 从什么时候开始动的，0 是没在动 */ },
    move = () => (T.hot = performance.now()),
    rest = () => {
      T.hot = 0;
      T.key = null;
    };
  b.onpointerenter = move;
  b.onpointerleave = rest;
  b.onfocus = () => b.matches(':focus-visible') && move();
  b.onblur = rest;
  tiles.set(b, T);
  seen_.observe(b);
  return b;
}
/* 小样里的字用现在这句歌词的头几个词。同一句换回来要给同一份词：排好的位置是按词记着的，换成新的就对不上了 */
const samples = new Map();
let sampleKey = '';
function sample() {
  const x = S.lines[hereI()],
    T = x ? toks(x.text) : [],
    c = x && isC(x.text),
    k = (sampleKey = x ? x.text : '');
  if (!samples.has(k)) {
    let n = 0;
    const W = [];
    for (const w of T.length ? T : toks('Sing it loud')) {
      n += w.w.length;
      if (W.length && (n > (c ? 6 : 15) || W.length >= (c ? 6 : 4))) break;
      W.push(w);
    }
    samples.set(
      k,
      W.map((w, i) => ({ w: w.w, sp: w.sp, t: 0.15 + i * Math.min(0.36, 1.3 / W.length) }))
    );
  }
  return samples.get(k);
}
const BGS = ['#26324f', '#4a2440', '#1f4440', '#543026', '#2c2a55', '#30303a'],
  CS = [
    ['#fff3df', '#ff8a5c'],
    ['#ffe3ec', '#ffcf5c'],
    ['#e9fff6', '#ff9d8a'],
    ['#fff0d6', '#f7b84b'],
    ['#eeeaff', '#6fd8d0'],
    ['#ffffff', '#ff6f8f']
  ];
let tileNo = 0;
function textTile(fx) {
  const n = tileNo++,
    a = n % BGS.length;
  return t => {
    const W = cv.width,
      H = cv.height,
      w = sample();
    g.fillStyle = BGS[a];
    g.fillRect(0, 0, W, H);
    lyric({ i: -100 - n, n: 0, tr: '', end: 2.9, W: w, fx }, t, pen.beat, {
      id: 'S' + n + sampleKey,
      k: n % 4 === 3 ? 6 : n % 3,
      y: H / 2,
      mw: W * 0.88,
      mh: H * 0.78,
      max: H * 0.5,
      lh: 1.02,
      kind: 'rise',
      col: CS[a][0],
      ic: { a: CS[a][1], b: '#fff', c: '#000' }
    });
  };
}
/* 背景里有些花纹是按成片大小画的，所以先画成原大再缩小 */
const full_ = mk('canvas');
full_.width = 1920;
full_.height = 1080;
const sceneTile = k => () => {
  onCanvas(full_, () => {
    g.globalAlpha = 1;
    SCENES[k].draw(
      {
        i: -9 - k,
        n: k,
        tr: '',
        end: 9,
        fx: { cb: 'none' },
        W: sample()
          .slice(0, 4)
          .map(w => ({ ...w, t: 0 }))
      },
      1,
      pen.beat
    );
  });
  g.drawImage(full_, 0, 0, cv.width, cv.height);
};
/* 每一帧只花几毫秒画小样，所以小样再多也不会卡住页面。先画过期的（刚露出来，或者换了歌词、配色），再画正指着的那一个 */
const TILE_STILL = 1.9; /* 定住的时候画第几秒：字都出来了 */
function tileLoop(ms) {
  requestAnimationFrame(tileLoop);
  if (!sideOn('fx', 'bg') || busy || document.hidden) return;
  sample();
  const L = [...tiles].filter(([b, T]) => T.on && b.offsetParent).map(e => e[1]),
    look = S.theme + fontKey(),
    keyOf_ = T => (T.still ? look : look + sampleKey),
    k = ms / 520,
    beat = { i: Math.floor(k), p: Math.exp(-(k % 1) * 0.52 * 7), x: k, d: (k % 1) * 0.52 },
    end = performance.now() + (playing ? 2 : 6),
    draw = T => {
      T.key = keyOf_(T);
      /* 从第一个字已经出来开始，不会空着一格 */
      const t = T.hot && !calm.matches ? 0.35 + ((Math.max(0, ms - T.hot) / 1000) % 2.35) : TILE_STILL;
      onCanvas(
        T.c,
        () => {
          g.globalAlpha = 1;
          T.draw(t);
        },
        T.hot ? beat : { i: 0, p: 0.4, x: 0, d: 0.13 }
      );
      T.c.classList.add('ok');
    };
  let big = 0;
  for (const T of L)
    if (T.key !== keyOf_(T)) {
      /* 背景小样画起来重，一帧最多一张 */
      if (performance.now() > end || (T.still && big++)) return;
      draw(T);
    }
  if (playing || calm.matches) return;
  for (const T of L) if (T.hot && !T.still) draw(T);
}
requestAnimationFrame(tileLoop);
bus.on('fonts', () => {
  for (const T of tiles.values()) T.key = null;
});
