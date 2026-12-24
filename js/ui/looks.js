/* “换样子”外面那几行：点进去单独改，右边写着现在用的是什么 */
const kinds = (get, name) => {
  const s = new Set(S.lines.map(get));
  return s.size === 1 ? name([...s][0]) : `${s.size} 种`;
};
const ROWS = [
  [
    'fx',
    () =>
      rowsOn()
        ? MODES[S.mode]
        : kinds(
            x => x.cb || '',
            v => (v ? (comboOf(v) || {}).n : '每段自动挑')
          )
  ],
  [
    'bg',
    () =>
      S.lines.some(x => x.bg)
        ? '用了照片'
        : kinds(
            x => x.style ?? '',
            v => (v === '' ? '每段自动挑' : SCENES[v].n)
          )
  ],
  ['col', () => (S.ink.c || S.ink.o ? '自己定的' : S.theme ? THEMES.find(t => t.id === S.theme).n : '跟着这套')],
  ['font', () => (S.own ? S.own.n : ZH[S.zh || 0].n)],
  ['mark', () => (S.logo.t || S.logo.img ? '有水印' : '没加水印')],
  ['mine', () => (styles_().length ? `存了 ${styles_().length} 套` : '还没有存')],
  ['more', () => '转场、译文、对唱']
];
for (const [k] of ROWS) {
  const b = mk('button', 'lrow');
  b.dataset.v = k;
  b.append(mk('span', '', SUBS_[k]), mk('small'));
  b.onclick = () => openSub(k);
  $('rows').append(b);
}
/* 动感：一次管住副歌镜头、字的大小变化、炸开重拼、按词意动 */
const DYN = {
  calm: { boost: 'off', voice: 'off', burst: false, moves: false },
  mid: { boost: 'mid', voice: 'soft', burst: false, moves: true },
  hard: { boost: 'hard', voice: 'hard', burst: true, moves: true }
};
for (const b of $('dyn').children)
  b.onclick = () => {
    melt();
    Object.assign(S, DYN[b.dataset.v]);
    after();
    bus.emit('look');
    showOff();
  };
function rowForm() {
  if (page !== 'look' || subNow() || !S.lines.length) return;
  const same = S.tpl && asTpl();
  $('rows')
    .querySelectorAll('button')
    .forEach((b, i) => (b.lastChild.textContent = same && i < 2 ? '跟着这套' : ROWS[i][1]()));
  const d = S.boost === 'off' ? 'calm' : S.boost === 'hard' ? 'hard' : 'mid';
  for (const b of $('dyn').children) press(b, b.dataset.v === d);
}
bus.on('step edited look form tab history', rowForm);
