/* 人看过、说没问题的，记在这一句的 seen 里，写成“哪种问题:当时的情况”。
   情况变了要重新提：太短的又改得更短，被挡住、出画面的换了画幅或平台。早先的项目只写了哪种问题，照旧算看过 */
const seenAs = (s, k) => `${k}:${{ fast: s && Math.round((s.end - s.t) * 100), safe: S.ratio + '-' + S.safe, wide: S.ratio }[k] ?? ''}`;
function passed(i, k) {
  const now_ = seenAs(
    show.find(q => q.i === i),
    k
  );
  return (S.lines[i].seen || '').split(',').some(q => {
    const [a, v] = q.split(':');
    return q === now_ || (a === k && (!v || (k === 'fast' && +now_.slice(5) >= v - 2)));
  });
}
/* 导出之前看一眼：哪些地方多半会出问题。只看数据，不改东西，人说过没问题的不列。
   每条：k 哪一种，n 有几处，I 是哪几句，i 是其中第一句，t 给人看的话 */
function estimatedIn(clip) {
  return S.est && show.some(s => (!clip || (s.end > clip.a && s.t < clip.b)) && !S.lines[s.i].heard);
}
function checkUp(clip) {
  const R = [],
    a = clip ? clip.a : 0,
    b = clip ? clip.b : dur,
    inn = clip ? show.filter(s => s.end > a && s.t < b) : show,
    add = (k, J, t) => {
      const I = J.filter(i => !passed(i, k));
      if (I.length) R.push({ k, n: I.length, i: I[0], I, t: t(I.length) });
    },
    where = f => inn.filter(f).map(s => s.i);
  add(
    'none',
    S.lines.flatMap((x, i) => (x.t == null ? [i] : [])),
    n => `${clip ? '全曲另有 ' : ''}${n} 句没有时间，不会出现在视频和字幕里`
  );
  add(
    'weak',
    where(s => S.lines[s.i].weak),
    n => `${n} 句没听清，时间可能不准`
  );
  add(
    'wrote',
    where(s => S.lines[s.i].wrote),
    n => `${n} 句是听着补上的，还没核对有没有错字`
  );
  add(
    'out',
    inn.filter(s => s.t > dur - 0.2).map(s => s.i),
    n => `${n} 句排在歌放完以后，看不到`
  );
  add(
    'fast',
    where(s => s.t <= dur - 0.2 && s.end - s.t < Math.max(0.35, s.W.reduce((v, w) => v + syl(w.w), 0) * 0.065)),
    n => `${n} 句一闪就过，来不及看清`
  );
  if (clip) {
    const cut = where(s => (s.t < a - 0.05 && lastOf(s.W).t > a + 0.1) || (s.t < b - 0.05 && lastOf(s.W).t > b - 0.05));
    add('cut', cut, () => '这一段的头尾切断了歌词');
  }
  return R;
}
