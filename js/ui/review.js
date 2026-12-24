/* 校对清单：把每一句的问题收在一起，列表、时间轴、“本句”都从这里问 */
const WHY = {
  none: ['没有时间', '还没有时间，不会出现在视频和字幕里'],
  weak: ['没听清', '这一句没听清，时间可能不准'],
  out: ['超出歌曲', '排在歌放完以后，看不到'],
  fast: ['显示太短', '显示太短，来不及看清'],
  safe: ['被按钮挡住', '会被平台的按钮和文案挡住'],
  wide: ['超出画面', '有一部分字在画面外']
};
let bad = new Map(),
  onlyBad = false;
/* 第 i 句有哪些问题。人看过、说没问题的不再提 */
const badOf = i => bad.get(i) || [];
function review() {
  const M = new Map(),
    add = (i, k) => {
      if ((S.lines[i].seen || '').split(',').includes(k)) return;
      M.set(i, [...(M.get(i) || []), k]);
    };
  if (!S.demo && !working && buf) {
    for (const c of checkUp()) for (const i of c.I) add(i, c.k);
    if (!rowsOn())
      for (const s of show) {
        const b = fitKnown(s),
          k = b && clash(b);
        if (k) add(s.i, k);
      }
  }
  const was = JSON.stringify([...bad]);
  bad = M;
  if (!M.size) onlyBad = false;
  if (was !== JSON.stringify([...M])) bus.emit('bad');
  badForm();
}
/* 量画面要一句一句真画，趁空闲做，放歌和导出时让开 */
let fitT = 0;
function fitSoon(ms = 500) {
  clearTimeout(fitT);
  if (S.demo || rowsOn()) return;
  fitT = setTimeout(
    () =>
      later(() => {
        if (!onWork() || playing || busy || working || tap || held) return fitSoon(900);
        const end = performance.now() + 14;
        let more = false;
        for (const s of show) {
          if (fitKnown(s)) continue;
          if (performance.now() > end) {
            more = true;
            break;
          }
          measure(s);
        }
        if (more) fitSoon(30);
        else review();
      }),
    ms
  );
}
function badForm() {
  const n = bad.size,
    b = $('chkBtn'),
    q = $('nextBad');
  $('lyN').textContent = S.lines.length ? `${S.lines.length} 句` : '';
  b.hidden = q.hidden = !S.lines.length || S.demo || working;
  b.textContent = !n ? '✓ 已核对' : onlyBad ? '显示全部' : `待核对 ${n}`;
  q.textContent = n ? `下一处待核对 · ${n}` : '';
  b.disabled = !n;
  if (!n) q.hidden = true;
  press(b, onlyBad);
  $('app').classList.toggle('hasBad', n > 0);
}
$('chkBtn').onclick = () => {
  onlyBad = !onlyBad;
  badForm();
  bus.emit('bad');
  if (onlyBad && !badOf(sel).length) nextBad(false);
};
/* 去下一处有问题的，顺便放给你听 */
function nextBad(hear = true) {
  const n = S.lines.length;
  for (let k = 1; k <= n; k++) {
    const i = (Math.max(sel, -1) + k + n) % n;
    if (!bad.has(i)) continue;
    if (page !== 'lyrics') go('lyrics');
    select(i);
    if (hear && S.lines[i].t != null) hearLine();
    return true;
  }
  say('都核对完了，可以导出了。');
  return false;
}
$('nextBad').onclick = () => nextBad();
/* 看过了，没问题。以后不再提这一条 */
function passLine() {
  const x = cur(),
    K = badOf(sel);
  if (!x) return;
  if (x.weak) {
    x.weak = false;
    x.fix = true;
  }
  const seen = new Set([...(x.seen || '').split(',').filter(Boolean), ...K.filter(k => k !== 'none' && k !== 'weak')]);
  if (seen.size) x.seen = [...seen].join();
  after();
  nextBad();
}
/* 被挡住、出了画面的，一次全挪开。每句只挪刚好够的距离，别的不动 */
const badFit = () => [...bad].filter(([, K]) => K.includes('safe') || K.includes('wide')).map(e => e[0]);
function dodgeAll() {
  const I = badFit(),
    n = I.filter(dodge).length;
  if (!n) {
    say('没找到合适的位置，可以在“文字”里把字调小一点。');
    return;
  }
  after();
  for (const i of I) measure(show.find(s => s.i === i));
  review();
  paint();
  say(`${n} 句已经挪开，不满意可以撤销。`);
}
$('fitAll').onclick = () => {
  $('mRat').hidePopover();
  dodgeAll();
};
bus.on('bad', () => {
  const n = badFit().length;
  $('fitAll').hidden = !n;
  $('fitAll').textContent = `把 ${n} 句自动挪开`;
});
bus.on('edited state times', review);
bus.on('edited look ratio fonts step safe', () => fitSoon());
