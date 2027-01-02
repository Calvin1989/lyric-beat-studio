/* 整首歌的样子：风格、颜色、字怎么放。选风格那一页、成片页、编辑器左边用的是同一份，打开哪边就搬到哪边。
   小图不是示意图，是拿现在这首歌的歌词真画出来的 */
let allStyles = false;
const styleBtns = () => [...$('styles').children];
/* 换完样子：记一步，把正在唱的这句放给人看 */
function lookDone(t) {
  bus.emit('words');
  after();
  showOff();
  if (onEdit() && !S.plain) say(`已换成“${t}”，不满意可以撤销。`);
}
for (const T of STYLES) {
  const b = mk('button', 'tile sty'),
    s = mk('span', '', T.n);
  b.dataset.v = T.id;
  s.append(mk('small', '', T.use));
  const c = mk('canvas');
  /* 真的小图画好以前，先放这种风格的样图 */
  c.style.background = `url(img/${T.id}.webp) center / cover`;
  b.append(c, s);
  b.onpointerenter = e => e.pointerType === 'mouse' && reelSoon(b);
  b.onpointerleave = reelStop;
  b.onclick = () => {
    if (busy) return;
    reelStop();
    melt();
    putOn(S, T.id);
    lookDone(T.n);
  };
  $('styles').append(b);
}
$('stylesMore').onclick = () => {
  allStyles = !allStyles;
  looksForm();
  looksSoon();
};
/* 颜色：不挑就用这种风格自己的 */
for (const k of ['', ...Object.keys(SKINS)]) {
  const b = mk('button', 'quiet'),
    i = mk('i'),
    K = SKINS[k];
  b.dataset.v = k;
  i.style.background = K ? `linear-gradient(135deg, ${K.cut[0][0]} 0 34%, ${K.cut[2][0]} 34% 62%, ${K.paper} 62%)` : '';
  b.append(i, K ? K.n : '按风格配');
  b.onclick = () => {
    if (busy || S.paper === k) return;
    melt();
    S.paper = k;
    lookDone(b.textContent);
  };
  $('skins').append(b);
}
const MODES = { word: '逐词出现', '': '拼在画里', sub: '底部字幕', ktv: 'KTV 双行' };
for (const k in MODES) {
  const b = mk('button', '', MODES[k]);
  b.dataset.v = k;
  b.onclick = () => {
    if (busy || S.mode === k) return;
    melt();
    S.mode = k;
    lookDone(MODES[k]);
  };
  $('modes').append(b);
}
$('penOn').onchange = e => {
  melt();
  S.pen = e.target.checked;
  after();
  showOff();
};
$('varyOn').onchange = e => {
  melt();
  S.vary = e.target.checked;
  after();
  showOff();
};
$('playOn').onchange = e => {
  melt();
  S.play = e.target.checked;
  after();
  showOff();
};
/* 放到看得见的那一边 */
const looksMove = () => $(page === 'pick' ? 'pickBox' : S.plain ? 'doneT' : 'looksAt').append($('looks')),
  looksOn = () => (page === 'pick' || sideOn('looks') || (S.plain && onEdit())) && S.lines.length > 0 && !!buf;
/* 按歌词从最合的排起；先露几种，别的点一下再出来。正在用的总是看得到 */
let rankFor = '';
function looksForm() {
  if (!looksOn()) return;
  const k = S.ttl + S.lines.map(x => x.text).join('\n');
  if (rankFor !== k) {
    rankFor = k;
    rankNow().forEach((id, i) => {
      const b = styleBtns().find(b => b.dataset.v === id);
      b.classList.toggle('best', !i);
      $('styles').append(b);
    });
  }
  styleBtns().forEach((b, i) => {
    press(b, b.dataset.v === styleNow().id);
    b.hidden = !allStyles && i >= (page === 'pick' ? 8 : 6) && b.dataset.v !== styleNow().id;
  });
  $('stylesMore').textContent = allStyles ? '收起' : `全部 ${STYLES.length} 种`;
  for (const b of $('skins').children) press(b, b.dataset.v === S.paper);
  for (const b of $('modes').children) press(b, b.dataset.v === S.mode);
  $('penOn').checked = S.pen;
  $('playOn').checked = S.play;
  $('varyOn').checked = S.vary;
  $('playL').hidden = S.mode !== 'word';
}
bus.on('step', p => ['pick', 'edit'].includes(p) && looksMove());
/* 小图趁空闲一张一张画：编辑器里放歌时不画，换了歌词、画幅、照片才重画 */
let looksT = 0;
const big3 = mk('canvas'),
  looksKey = () => JSON.stringify([S.ratio, S.ttl, S.sub, S.trOn, S.pen, S.play, S.vary, S.seed, S.mode, S.mine.length, show.length > 0].concat(S.lines.slice(0, 14).map(x => [withBreaks(x), x.tr, x.at, x.icon, x.shot, x.act])));
function looksSoon(ms = 200) {
  clearTimeout(looksT);
  if (looksOn()) looksT = setTimeout(() => later(looksDraw), ms);
}
async function looksDraw() {
  /* 画一张要小半秒，放着歌画，成片就会一顿一顿，所以等停下来再画 */
  if (!looksOn() || playing || reel.on || busy || document.hidden) return;
  const k = looksKey(),
    b = styleBtns().find(q => q.offsetParent && q.dataset.k !== k);
  if (!b) return;
  const id = b.dataset.v,
    c = b.firstChild,
    n = FONTS[S.face] ? S.face : lookOf(id).font,
    tx = S.lines.slice(0, 14).map(x => x.text).join('') + S.ttl,
    still_ = () => looksOn() && !busy && k === looksKey();
  await needZh(n);
  await Promise.all([font(40, false, FONTS[n]), font(40, true, FONTS[n])].map(f => document.fonts.load(f, tx).catch(() => {})));
  if (!still_()) return looksSoon();
  sizeCanvas(S.ratio, big3);
  const had = styleBtns().flatMap(q => (q !== b && q.dataset.k === k && q.at ? [q.at] : []));
  /* 缺的照片和实景，等它们到了再画一遍 */
  for (let i = 0; i < 3; i++) {
    lacks.length = 0;
    b.at = peek(P => putOn(P, id), big3, had);
    if (!lacks.length) break;
    await Promise.all(lacks.splice(0));
    if (!still_()) return looksSoon();
  }
  c.width = 480;
  c.height = Math.round((480 * big3.height) / big3.width);
  c.getContext('2d').drawImage(big3, 0, 0, c.width, c.height);
  b.dataset.k = k;
  $('styles').dataset.r = S.ratio;
  looksSoon(16);
}
/* 鼠标停在哪张小图上，哪张就动起来：从图里那一句往后放几秒，不出声 */
const reel = { c: mk('canvas'), on: null, wait: 0 },
  reelShow = b => b.firstChild.getContext('2d').drawImage(reel.c, 0, 0, b.firstChild.width, b.firstChild.height);
function reelSoon(b) {
  reelStop();
  reel.wait = setTimeout(() => {
    if (playing || busy || calm.matches || !looksOn() || b.dataset.k !== looksKey()) return;
    const R = reelOf(P => putOn(P, b.dataset.v), b.at?.i);
    if (!R) return;
    sizeCanvas(S.ratio, reel.c);
    const me = (reel.on = { b, R });
    let t0 = 0;
    const go = ms => {
      if (reel.on !== me) return;
      if (playing || busy) return reelStop();
      /* 先把这几秒要用的备好，再动 */
      if (!t0 && R.draw(reel.c, R.from, true)) t0 = ms;
      if (t0) {
        R.draw(reel.c, Math.min(dur, R.from + (((ms - t0) / 1000) % 8)));
        reelShow(b);
      }
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }, 260);
}
function reelStop() {
  clearTimeout(reel.wait);
  const me = reel.on;
  reel.on = null;
  if (!me) return;
  me.R.draw(reel.c, me.R.still);
  reelShow(me.b);
  looksSoon();
}
bus.on('fonts', () => {
  for (const b of styleBtns()) delete b.dataset.k;
});
bus.on('step side edited ratio fonts play', () => {
  looksForm();
  looksSoon();
});
