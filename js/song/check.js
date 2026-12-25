/* 导出之前看一眼：哪些地方多半会出问题。只看数据，不改东西。
   每条：k 哪一种，n 有几处，I 是哪几句，i 是其中第一句，t 给人看的话 */
function checkUp(clip) {
  const R = [],
    a = clip ? clip.a : 0,
    b = clip ? clip.b : dur,
    inn = show.filter(s => s.end > a && s.t < b),
    add = (k, I, t) => I.length && R.push({ k, n: I.length, i: I[0], I, t: t(I.length) }),
    where = f => inn.filter(f).map(s => s.i);
  add(
    'none',
    S.lines.flatMap((x, i) => (x.t == null ? [i] : [])),
    n => `${n} 句没有时间，不会出现在视频和字幕里`
  );
  add(
    'weak',
    where(s => S.lines[s.i].weak),
    n => `${n} 句没听清，时间可能不准`
  );
  add(
    'out',
    show.filter(s => s.t > dur - 0.2).map(s => s.i),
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
