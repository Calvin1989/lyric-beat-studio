/* 每一组标题的右边，写着现在用的是什么 */
const kinds = (get, name) => {
  const s = new Set(S.lines.map(get));
  return s.size === 1 ? name([...s][0]) : `${s.size} 种`;
};
const NOW_ = {
  fx: () =>
    kinds(
      x => x.cb || '',
      v => (v ? (comboOf(v) || {}).n : '每段自动')
    ),
  mode: () => MODES[S.mode],
  col: () => (S.ink.c || S.ink.o ? '自定义' : S.theme ? THEMES.find(t => t.id === S.theme).n : '跟随模板'),
  font: () => (S.own ? S.own.n : ZH[S.zh || 0].n),
  mark: () => (S.logo.t || S.logo.img ? '有水印' : '没有水印'),
  mine: () => (styles_().length ? `${styles_().length} 套` : '')
};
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
  if (page !== 'look' || !S.lines.length) return;
  for (const k in NOW_) $('v-' + k).textContent = NOW_[k]();
  const d = S.boost === 'off' ? 'calm' : S.boost === 'hard' ? 'hard' : 'mid';
  for (const b of $('dyn').children) press(b, b.dataset.v === d);
}
bus.on('step edited look form tab history', rowForm);
