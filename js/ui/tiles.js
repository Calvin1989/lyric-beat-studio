/* 会动的小样：用真正的绘制函数画，看到什么就是什么。只画露出来的；放歌时停下，不拖慢预览 */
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
  tiles.set(b, { c, draw, on: false, key: null, n: tiles.size });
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
/* 每一帧只花几毫秒画小样，轮流来，所以小样再多也不会卡住页面。
   先画过期的（刚露出来，或者换了歌词、配色），有空再让会动的往前走。各个小样错开时间，不会一起变空白 */
let tileAt = 0;
function tileLoop(ms) {
  requestAnimationFrame(tileLoop);
  if (!sideOn('fx', 'bg') || busy || document.hidden) return;
  sample();
  const L = [...tiles].filter(([b, T]) => T.on && b.offsetParent).map(e => e[1]),
    look = S.theme + fontKey(),
    keyOf_ = T => (T.still ? look : look + sampleKey),
    moving = !playing && !calm.matches,
    k = ms / 520,
    beat = { i: Math.floor(k), p: Math.exp(-(k % 1) * 0.52 * 7), x: k, d: (k % 1) * 0.52 },
    end = performance.now() + (playing ? 2 : 6),
    draw = T => {
      T.key = keyOf_(T);
      const t = moving ? 0.35 + ((ms / 1000 + T.n * 0.43) % 2.9) : 1.9; /* 从第一个字已经出来开始，不会空着一格 */
      onCanvas(
        T.c,
        () => {
          g.globalAlpha = 1;
          T.draw(Math.min(t, 2.7));
        },
        beat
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
  if (!moving) return;
  const M = L.filter(T => !T.still);
  for (let n = 0; n < M.length && performance.now() < end; n++) draw(M[tileAt++ % M.length]);
}
requestAnimationFrame(tileLoop);
bus.on('fonts', () => {
  for (const T of tiles.values()) T.key = null;
});
