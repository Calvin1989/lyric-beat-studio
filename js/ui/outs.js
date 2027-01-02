/* 一首歌做几个成片版本：横屏整首、竖屏副歌……歌词、时间共用一份，每个版本记自己的画幅、片段和样子，见 flow/outs.js */
const OUT_MAX = 12,
  outName = o => [RATIOS[o.ratio][0], o.clip ? Math.round(o.clip.b - o.clip.a) + ' 秒' : S.seg ? '整段' : '整首', styleBy(o.look.style).n].join(' · '),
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
  syncOut();
  S.outs.push(outNow());
  S.out = S.outs.length - 1;
  after();
  outForm();
  say('新版本先和刚才那个一样。换画面尺寸、选片段、换风格，只改这一个。');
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
  if (S.plain && onEdit()) $('dOuts').replaceChildren(...(S.outs.length > 1 ? [mk('h3', '', '正在看哪个版本'), ...outBtns(false)] : []));
  if (page !== 'export') return;
  const add = mk('button', 'quiet', '＋ 再做一个版本');
  add.title = '比如横屏整首之外，再做一个竖屏副歌';
  add.disabled = S.outs.length >= OUT_MAX;
  add.onclick = addOut;
  $('outs').replaceChildren(...outBtns(true), add);
}
bus.on('step history clip range ratio refresh', outForm);
/* 歌是从视频里来的，画幅就选最接近原视频的 */
const filmRatio = () => {
  const m = MEDIA[S.film],
    off = k => Math.abs(Math.log(((m.w / m.h) * SIZES[k][1]) / SIZES[k][0]));
  return m ? Object.keys(SIZES).sort((a, b) => off(a) - off(b))[0] : S.ratio;
};
