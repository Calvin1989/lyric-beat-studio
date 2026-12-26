/* 整套样子的那一格格。选模板那一页和左边的“模板”用的是同一组，打开哪边就搬到哪边。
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
  if (onEdit() && !S.plain)
    say(coverUsed() && !coverPic() ? '已换成“' + n + '”。还没有封面，在“歌曲”里选一张。' : `已换成“${n}”，不满意可以撤销。`);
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
    /* 有几个版本时，在导出那里换的只算这一个版本的 */
    if (page === 'export') ownLook();
    putOn(T.id);
    dressed(T.n);
  };
  $('tpls').append(b);
}
bus.on('step', p => {
  if (p === 'export') $('eTpl').append($('tpls'));
  if (p === 'edit') $(S.plain ? 'doneT' : 'tplBox').append($('tpls'));
  if (p !== 'pick') return;
  $('pickBox').append($('tpls'));
  /* 推荐的排第一个 */
  const v = suggestNow();
  for (const b of $('tpls').children) b.classList.toggle('best', b.dataset.v === v);
  $('tpls').prepend($('tpls').querySelector('.best'));
});
/* 现在的样子和这一套是不是一模一样。在它上面又改过的，标“改过” */
const tplOn = () =>
  (page === 'pick' || (page === 'export' && $('eLook').open) || sideOn('tpl') || (S.plain && onEdit())) && S.lines.length > 0 && !!buf;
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
/* 小图趁空闲一张一张画：编辑器里放歌时不画，换了歌词、画幅、照片才重画 */
let tplT = 0;
const big3 = mk('canvas'),
  tplLine = () => S.lines[sampleAt(S.lines)],
  tplKey = () => {
    const x = tplLine();
    return JSON.stringify([
      S.ratio,
      withBreaks(x),
      x.tr,
      x.t == null,
      x.bg,
      !!MEDIA[x.bg],
      S.trOn,
      S.trC,
      S.ttl,
      S.sub,
      S.logo,
      S.cover,
      !!MEDIA[S.cover],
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
  /* 成片页一打开就在放歌，小图不能一直空着：放歌时也画，只是慢一点 */
  if (!tplOn() || (playing && !S.plain) || busy || document.hidden) return;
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
    if (!tplOn() || (playing && !S.plain) || busy || k !== tplKey()) return tplSoon();
  }
  sizeCanvas(S.ratio, big3);
  peek(dress(T), big3);
  c.width = 480;
  c.height = Math.round((480 * big3.height) / big3.width);
  c.getContext('2d').drawImage(big3, 0, 0, c.width, c.height);
  c.classList.add('ok');
  b.dataset.k = k;
  $('tpls').dataset.r = S.ratio;
  tplSoon(playing ? 300 : 16);
}
bus.on('fonts', () => {
  for (const b of $('tpls').children) delete b.dataset.k;
});
$('eLook').ontoggle = () => {
  tplForm();
  tplSoon();
};
bus.on('step side edited look ratio fonts play form', () => {
  tplForm();
  tplSoon();
});
