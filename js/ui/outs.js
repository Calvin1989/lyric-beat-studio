/* 一首歌做几个成片版本：横屏整首、竖屏副歌……歌词、时间、样子共用一份，每个版本只记自己的画幅、片段和平台参考。
   字的位置本来就是每种画幅各记各的，所以换版本不会互相影响 */
const outNow = () => ({ ratio: S.ratio, safe: S.safe, clip: S.clip && { ...S.clip } }),
  outName = o => `${RATIOS[o.ratio][0]} · ${o.clip ? Math.round(o.clip.b - o.clip.a) + ' 秒' : S.seg ? '整段' : '整首'}`,
  /* 文件名里写上是哪个版本，几个文件放在一起分得清 */
  outTag = () => (S.outs.length > 1 ? ' ' + outName(outNow()).replace(' · ', ' ') : useClip ? ' 片段' : '');
/* 手上改的先记回现在这个版本 */
const syncOut = () => {
  if (S.outs.length) S.outs[S.out] = outNow();
};
function useOut(k) {
  if (busy || k === S.out || !S.outs[k]) return;
  syncOut();
  stop();
  melt();
  const o = S.outs[k];
  S.out = k;
  S.safe = o.safe;
  S.clip = o.clip && { ...o.clip };
  S.ratio = o.ratio;
  sizeCanvas(S.ratio);
  cache.clear();
  after();
  refresh();
  bus.emit('ratio');
}
function addOut() {
  if (busy) return;
  if (!S.outs.length) S.outs = [outNow()];
  else syncOut();
  S.outs.push(outNow());
  S.out = S.outs.length - 1;
  after();
  say('新版本先和刚才那个一样，换画幅、选片段，只改这一个。');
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
function outForm() {
  if (page !== 'export') return;
  const A = S.outs.length ? S.outs.map((o, i) => (i === S.out ? outNow() : o)) : [outNow()],
    add = mk('button', 'quiet', '＋ 再做一个版本');
  add.title = '比如横屏整首之外，再做一个竖屏副歌';
  add.disabled = A.length >= 12;
  add.onclick = addOut;
  $('outs').replaceChildren(
    ...A.map((o, i) => {
      const d = mk('div', 'out'),
        b = mk('button', '', outName(o));
      press(b, i === S.out);
      b.onclick = () => useOut(i);
      d.append(b);
      if (A.length > 1) {
        const x = mk('button', 'quiet');
        setIcon(x, 'del', `删除“${outName(o)}”`);
        x.onclick = () => dropOut(i);
        d.append(x);
      }
      return d;
    }),
    add
  );
}
bus.on('step history clip range ratio refresh', outForm);
