/* “以前的版本”列表 */
const pastDiff = p => {
  const L = JSON.parse(p.j).lines,
    n = Math.max(L.length, S.lines.length);
  let d = 0;
  for (let i = 0; i < n; i++) {
    const x = L[i],
      y = S.lines[i];
    if (!x || !y || x.text !== y.text || (x.tr || '') !== (y.tr || '') || JSON.stringify([x.t, x.wt]) !== JSON.stringify([y.t, y.wt])) d++;
  }
  return d ? `有 ${d} 句和现在不一样` : '歌词和时间跟现在一样';
};
function pastForm() {
  const A = (past || []).map((p, k) => ({ p, k })).reverse(),
    now_ = JSON.stringify(S);
  $('past').replaceChildren(
    ...A.filter(({ p }) => p.j !== now_).map(({ p, k }) => {
      const b = mk('button', 'lrow'),
        s = mk('span', '', dayOf(p.at) + (p.why ? ` · ${p.why}` : ''));
      b.append(s, mk('small', '', pastDiff(p)));
      b.onclick = async () => {
        $('dPast').close();
        const r = usePast(k),
          part = r === 'cut';
        if (part ? await pastPart(k) : r)
          say(
            part ? '已经退回那时候的样子，做的那一段也换回去了。想回来，再打开“以前的版本”。' : '已经退回那时候的样子。想回来，点“撤销”。',
            1
          );
        else say('现在正忙，等一下再试。');
      };
      return b;
    })
  );
  if (!$('past').firstChild) $('past').append(mk('p', 'dim', '还没有。做一会儿就会自动留下。'));
}
$('pastBtn').onclick = () => {
  $('mPrj').hidePopover();
  if (busy) return;
  flush();
  pastForm();
  $('dPast').showModal();
};
bus.on('state edited', () => ($('pastBtn').disabled = S.demo || !S.lines.length));
