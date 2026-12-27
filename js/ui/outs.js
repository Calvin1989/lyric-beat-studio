/* 一首歌做几个成片版本：横屏整首、竖屏副歌……歌词、时间共用一份，每个版本记自己的画幅、片段和平台参考。
   样子平时也共用，给某个版本单独选了模板才分开，见 flow/wear.js。
   字的位置本来就是每种画幅各记各的，所以换版本不会互相影响 */
const tplName = id => (TPLS.find(t => t.id === id) || TPLS[0]).n,
  outName = o =>
    [RATIOS[o.ratio][0], o.clip ? Math.round(o.clip.b - o.clip.a) + ' 秒' : S.seg ? '整段' : '整首', o.look && tplName(o.look.tpl)]
      .filter(Boolean)
      .join(' · '),
  /* 文件名里写上是哪个版本，几个文件放在一起分得清 */
  outTag = () => (S.outs.length > 1 ? ' V' + (S.out + 1) + ' ' + outName(outNow()).replaceAll(' · ', ' ') : useClip ? ' 片段' : '');
/* 换完版本，画面、按钮都跟上 */
function outShown() {
  sizeCanvas(S.ratio);
  cache.clear();
  after();
  refresh();
  bus.emit('words');
  bus.emit('ratio');
}
function useOut(k) {
  if (busy || k === S.out || !S.outs[k]) return;
  stop();
  melt();
  turnOut(k);
  outShown();
}
function addOut() {
  if (busy) return;
  if (!S.outs.length) S.outs = [outNow()];
  else syncOut();
  S.outs.push(outNow());
  S.out = S.outs.length - 1;
  after();
  outForm();
  say('新版本先和刚才那个一样，换画幅、选片段、换样子，只改这一个。');
}
/* 画幅、片段都不变，再配两套没用过的模板：同一段副歌发几条，每条不一样 */
const MORE = 2;
function addLooks() {
  if (busy) return;
  if (!S.outs.length) S.outs = [outNow()];
  else syncOut();
  const at = S.out,
    had = new Set(S.outs.map(o => (o.look || S.base || S).tpl).concat(S.tpl)),
    /* 都用自己的照片时，背景一样，字的放法也一样的两套看不出区别 */
    photo = S.lines.every(x => x.bg),
    likeNow = id => !!S.mode && TEMPLATES.find(t => t.id === id).set.mode === S.mode,
    /* 适合这首歌的排最前，一句一屏的排前面，它们花样多，彼此差得也大 */
    best = suggest(S.lines, bpmNow()),
    rank = T => (T.id === best ? 0 : T.set.mode ? 2 : 1),
    A = TEMPLATES.filter(T => !had.has(T.id) && !(photo && likeNow(T.id)))
      .sort((a, b) => rank(a) - rank(b))
      .map(T => T.id),
    n = Math.min(MORE, A.length, 12 - S.outs.length);
  melt();
  for (const id of A.slice(0, n)) {
    const { look, ...o } = S.outs[at];
    S.outs.push(o);
    turnOut(S.outs.length - 1);
    ownLook();
    putOn(id);
    syncOut();
  }
  turnOut(at);
  outShown();
  outForm();
  say(n ? `加了 ${n} 个版本：${A.slice(0, n).map(tplName).join('、')}。点上面的名字看，不喜欢就删掉或者换一套。` : '每套模板都用上了。');
}
function dropOut(k) {
  if (S.outs.length < 2) return;
  syncOut();
  if (k === S.out) useOut(k ? k - 1 : 1);
  S.outs.splice(k, 1);
  if (S.out > k) S.out--;
  if (S.outs.length < 2) {
    S.outs = [];
    S.out = 0;
    S.base = null;
  }
  after();
  outForm();
}
/* 一个个版本的按钮。成片那一页只能点着看，导出那里还能删 */
const outBtns = drop => {
  const A = S.outs.length ? S.outs.map((o, i) => (i === S.out ? outNow() : o)) : [outNow()];
  return A.map((o, i) => {
    const d = mk('div', 'out'),
      b = mk('button', '', (A.length > 1 ? 'V' + (i + 1) + ' · ' : '') + outName(o));
    press(b, i === S.out);
    b.onclick = () => useOut(i);
    d.append(b);
    if (drop && A.length > 1) {
      const x = mk('button', 'quiet');
      setIcon(x, 'del', `删除“${outName(o)}”`);
      x.onclick = () => dropOut(i);
      d.append(x);
    }
    return d;
  });
};
function outForm() {
  if (S.plain && onEdit()) {
    const many_ = S.outs.length > 1;
    $('dOuts').replaceChildren(...(many_ ? [mk('h3', '', '正在看哪个版本'), ...outBtns(false)] : []));
  }
  if (page !== 'export') return;
  for (const b of $('presetList').children) {
    b.disabled = busy || S.outs.length >= 12;
    b.hidden = b.dataset.tpl === 'film' && !MEDIA[S.film];
  }
  const add = mk('button', 'quiet', '＋ 再做一个版本'),
    more = mk('button', 'quiet', '＋ 再配两种样子');
  add.title = '比如横屏整首之外，再做一个竖屏副歌';
  more.title = '画面尺寸和片段不变，换两套模板各出一个，一次导出几条不一样的';
  add.disabled = more.disabled = S.outs.length >= 12;
  add.onclick = addOut;
  more.onclick = addLooks;
  $('outs').replaceChildren(...outBtns(true), add, more);
  const own = !!S.outs[S.out]?.look;
  $('v-look').textContent = tplName(S.tpl);
  $('eLookN').hidden = S.outs.length < 2;
  $('eLookN').textContent = own ? '这个版本有自己的样子，在这里和编辑器里改，都不影响别的版本。' : '在这里换，只换这一个版本的。';
  $('eShare').hidden = !own;
}
$('eShare').onclick = () => {
  if (busy) return;
  melt();
  shareLook();
  outShown();
};
bus.on('step history clip range ratio refresh', outForm);

/* 变体在写入前分离样式。保留已有片段，横屏完整版使用整个项目的音源。 */
function makeVersion(ratio, clip, tpl, safe = '') {
  if (busy || S.outs.length >= 12) return;
  stop();
  syncOut();
  if (!S.outs.length) S.outs.push(outNow());
  S.outs.push({ ...outNow(), ratio, safe, clip });
  turnOut(S.outs.length - 1);
  ownLook();
  if (tpl) putOn(tpl);
  if (tpl === 'film' && S.film) for (const x of S.lines) {
    noMedia(x);
    Object.assign(x, FILM_BG());
  }
  syncOut();
  outShown();
  seek(clip ? clip.a : goodAt(show[0]));
}
const filmRatio = () => {
  const m = MEDIA[S.film];
  return !m ? S.ratio : Object.keys(SIZES).sort((a,b) => {
    const distance = k => Math.abs(Math.log(m.w / m.h * SIZES[k][1] / SIZES[k][0]));
    return distance(a) - distance(b);
  })[0];
};
for (const [title, ratio, short, tpl, safe] of [
  ['抖音 · 竖屏片段', 'v', true, '', 'dy'],
  ['小红书 · 3:4 片段', 'p', true, ''],
  ['B 站 · 横屏完整版', 'h', false, ''],
  ['音乐分享 · 方形唱片', 's', false, 'vinyl'],
  ['翻唱 · 原视频配底部字幕', '', false, 'film'],
  ['KTV · 横屏双行', 'h', false, 'ktv']
]) {
  const b = mk('button', '', title);
  b.dataset.tpl = tpl;
  b.onclick = () => {
    makeVersion(ratio || filmRatio(), short ? S.clip || pickClip(30) : null, tpl, safe);
    $('publish').open = false;
    $('expMsg').textContent = tpl === 'film' ? '已匹配最接近原视频的画幅，请检查裁切。' : '已新建版本，原版本保留在上方。';
  };
  $('presetList').append(b);
}
