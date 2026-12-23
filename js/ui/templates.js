/* “模板”页：整套样子点一下全换。小图不是示意图，是拿现在这首歌的同一句歌词真画出来的 */
function wear(o, id) {
  const img = S.logo.img; /* 水印图片只在这个项目里，换风格不能丢 */
  dressUp(S, o);
  S.logo.img = img;
  S.tpl = id;
  bus.emit('words');
  after();
  relook();
  showOff();
}
const TPLS = [{ id: '', n: '自动搭配', use: '每段按歌词挑，都不一样' }, ...TEMPLATES],
  dress = T => P => (T.id ? dressUp(P, fullSet(T)) : undress(P));
for (const T of TPLS) {
  const b = mk('button', 'tile tpl'),
    s = mk('span', '', T.n);
  b.dataset.v = T.id;
  s.append(mk('small', '', T.use));
  b.append(mk('canvas'), s);
  b.onclick = () => {
    if (busy) return;
    melt();
    setScope('all');
    if (T.id) wear(fullSet(T), T.id);
    else {
      undress(S);
      S.tpl = '';
      bus.emit('words');
      after();
      relook();
      showOff();
    }
    say(`换成“${T.n}”了，不满意可以撤销。`);
  };
  $('tpls').append(b);
}
/* 现在的样子和这一套是不是一模一样。在它上面又改过的，标“改过” */
const lookOf = P => JSON.stringify([LOOK_KEYS.map(k => P[k]), P.lines.map(x => LINE_KEYS.map(k => x[k] ?? null))]);
function tplForm() {
  if (stepNo !== 3 || !show.length) return;
  const T = TPLS.find(q => q.id === S.tpl) || TPLS[0],
    P = twin(S);
  dress(T)(P);
  const same = lookOf(P) === lookOf(S);
  for (const b of $('tpls').children) {
    const on = b.dataset.v === T.id;
    press(b, on && same);
    b.classList.toggle('mod', on && !same);
  }
}
/* 小图趁空闲一张一张画：放歌时不画，换了歌词、画幅、照片才重画 */
let tplT = 0;
const big3 = mk('canvas'),
  /* 用第一段的第二句：每套模板最有代表性的背景排在第一段，段尾那句又会赶上转场 */
  tplAt = () => clamp(show.filter(s => s.sec === show[0].sec).length - 2, 0, 1),
  tplKey = () => {
    const x = S.lines[show[tplAt()].i];
    return JSON.stringify([
      S.ratio,
      x.text,
      x.tr,
      x.bg,
      !!MEDIA[x.bg],
      S.trOn,
      S.ttl,
      S.sub,
      S.logo,
      show.length,
      S.seed,
      S.fseed
    ]);
  };
function tplSoon(ms = 200) {
  clearTimeout(tplT);
  if (stepNo === 3 && $('look').dataset.t === 'tpl' && show.length) tplT = setTimeout(() => later(tplDraw), ms);
}
async function tplDraw() {
  if (stepNo !== 3 || $('look').dataset.t !== 'tpl' || playing || busy || working || !show.length || document.hidden) return;
  const k = tplKey(),
    b = [...$('tpls').children].find(q => q.dataset.k !== k);
  if (!b) return;
  const T = TPLS.find(q => q.id === b.dataset.v),
    zh = (T.set || {}).zh,
    c = b.firstChild,
    x = S.lines[show[tplAt()].i];
  if (zh && cjn(x.text)) {
    await needZh(zh);
    await document.fonts.load(`${ZH[zh].w} 40px ${ZH[zh].f}`, x.text).catch(() => {});
    if (playing || busy || working || k !== tplKey()) return tplSoon();
  }
  sizeCanvas(S.ratio, big3);
  peek(dress(T), big3, tplAt());
  c.width = 360;
  c.height = Math.round((360 * big3.height) / big3.width);
  c.getContext('2d').drawImage(big3, 0, 0, c.width, c.height);
  c.classList.add('ok');
  b.dataset.k = k;
  $('tpls').dataset.r = S.ratio;
  tplSoon(16);
}
bus.on('fonts', () => {
  for (const b of $('tpls').children) delete b.dataset.k;
});
bus.on('step edited look ratio fonts play tab', () => {
  tplForm();
  tplSoon();
});
