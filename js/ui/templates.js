/* 整套样子的那一格格。挑样子那一页和“换样子”面板用的是同一组，打开哪边就搬到哪边。
   小图不是示意图，是拿现在这首歌的歌词真画出来的 */
function wear(o) {
  const img = S.logo.img; /* 水印图片只在这个项目里，换风格不能丢 */
  dressUp(S, o);
  S.logo.img = img;
  S.tpl = '';
}
const TPLS = [...TEMPLATES, { id: '', n: '每段不一样', use: '每段按歌词挑一种' }],
  dress = T => P => (T.id ? dressUp(P, fullSet(T)) : undress(P));
/* 换完整套以后：字体、预览、面板都跟上 */
function dressed(n) {
  bus.emit('words');
  after();
  relook();
  showOff();
  if (page === 'look') say(`换成“${n}”了，不满意可以撤销。`);
}
for (const T of TPLS) {
  const b = mk('button', 'tile tpl'),
    s = mk('span', '', T.n);
  b.dataset.v = T.id;
  s.append(mk('small', '', T.use));
  b.append(mk('canvas'), s);
  b.onclick = () => {
    if (busy) return;
    melt();
    putOn(T.id);
    dressed(T.n);
  };
  $('tpls').append(b);
}
bus.on('step', p => {
  const on = p === 'pick' || p === 'look';
  if (on) $(p === 'pick' ? 'pickBox' : 'tplBox').append($('tpls'));
  const first = v => {
    const b = [...$('tpls').children].find(q => q.dataset.v === v);
    if (b) $('tpls').prepend(b);
    return b;
  };
  if (p === 'pick') {
    /* 推荐的排第一个 */
    for (const b of $('tpls').children) b.classList.remove('best');
    first(suggestNow()).classList.add('best');
  }
  /* 面板里先只露四个，正在用的一定在里面 */
  if (p === 'look' && [...$('tpls').children].findIndex(b => b.dataset.v === S.tpl) > 3) first(S.tpl);
});
const moreTpls = v => {
  $('look').classList.toggle('all', v);
  $('tplAll').hidden = v;
  tplSoon();
};
$('tplAll').onclick = () => moreTpls(true);
bus.on('step', p => p === 'look' && moreTpls(false));
/* 现在的样子和这一套是不是一模一样。在它上面又改过的，标“改过” */
const tplOn = () => (page === 'pick' || (page === 'look' && !subNow() && scope === 'all')) && S.lines.length > 0 && !!buf;
function tplForm() {
  if (!tplOn()) return;
  const same = page === 'pick' || asTpl();
  for (const b of $('tpls').children) {
    const on = b.dataset.v === S.tpl;
    press(b, on && same);
    b.classList.toggle('mod', on && !same);
  }
}
/* 现在就是这套模板原来的样子，没改过 */
const asTpl = () => {
  const T = TPLS.find(q => q.id === S.tpl),
    P = twin(S);
  dress(T)(P);
  return lookOf(P) === lookOf(S);
};
/* 小图趁空闲一张一张画：放歌时不画，换了歌词、画幅、照片才重画 */
let tplT = 0;
const big3 = mk('canvas'),
  tplLine = () => S.lines[sampleAt(S.lines)],
  tplKey = () => {
    const x = tplLine();
    return JSON.stringify([
      S.ratio,
      x.text,
      x.tr,
      x.t == null,
      x.bg,
      !!MEDIA[x.bg],
      S.trOn,
      S.ttl,
      S.sub,
      S.logo,
      show.length > 0,
      S.seed,
      S.fseed
    ]);
  };
function tplSoon(ms = 200) {
  clearTimeout(tplT);
  if (tplOn()) tplT = setTimeout(() => later(tplDraw), ms);
}
async function tplDraw() {
  if (!tplOn() || playing || busy || document.hidden) return;
  const k = tplKey(),
    b = [...$('tpls').children].find(q => q.offsetParent && q.dataset.k !== k);
  if (!b) return;
  const T = TPLS.find(q => q.id === b.dataset.v),
    zh = (T.set || {}).zh,
    c = b.firstChild,
    x = tplLine();
  if (zh && cjn(x.text)) {
    await needZh(zh);
    await document.fonts.load(`${ZH[zh].w} 40px ${ZH[zh].f}`, x.text).catch(() => {});
    if (!tplOn() || playing || busy || k !== tplKey()) return tplSoon();
  }
  sizeCanvas(S.ratio, big3);
  peek(dress(T), big3);
  c.width = 480;
  c.height = Math.round((480 * big3.height) / big3.width);
  c.getContext('2d').drawImage(big3, 0, 0, c.width, c.height);
  c.classList.add('ok');
  b.dataset.k = k;
  $('tpls').dataset.r = S.ratio;
  tplSoon(16);
}
bus.on('fonts', () => {
  for (const b of $('tpls').children) delete b.dataset.k;
});
bus.on('step edited look ratio fonts play tab form', () => {
  tplForm();
  tplSoon();
});
