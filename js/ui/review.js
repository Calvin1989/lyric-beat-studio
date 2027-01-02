/* 校对清单：把每一句的问题收在一起，列表、时间轴、右边都从这里问 */
const WHY = {
  none: ['没有时间', '还没有时间，不会出现在视频和字幕里'],
  weak: ['没听清', '这一句没听清，或者唱的不是这几个字，时间可能不准'],
  wrote: ['听写的', '这一句是听着补上的，看一眼有没有错字'],
  out: ['超出歌曲', '排在歌放完以后，看不到'],
  fast: ['显示太短', '显示太短，来不及看清']
};
let bad = new Map(),
  onlyBad = false;
/* 第 i 句有哪些问题 */
const badOf = i => bad.get(i) || [];
function review() {
  const M = new Map(),
    add = (i, k) => M.set(i, [...(M.get(i) || []), k]);
  if (!S.demo && !working && buf) {
    for (const c of checkUp()) for (const i of c.I) add(i, c.k);
  }
  const was = JSON.stringify([...bad]);
  bad = M;
  if (!M.size) onlyBad = false;
  if (was !== JSON.stringify([...M])) bus.emit('bad');
  badForm();
}
function badForm() {
  const n = bad.size,
    b = $('chkBtn');
  $('lyN').textContent = S.lines.length ? `${S.lines.length} 句` : '';
  /* 还有漏掉的歌词没补，就不能说没问题 */
  b.hidden = !S.lines.length || S.demo || working || (!n && missNow().length > 0);
  b.textContent = !n ? '未发现明显问题' : onlyBad ? '显示全部' : `待核对 ${n}`;
  b.disabled = !n;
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
    showLine();
    select(i);
    if (hear && S.lines[i].t != null) hearLine();
    return true;
  }
  say('都核对完了。接着挑样子、改画面，或者直接导出。');
  return false;
}
/* 看过了，没问题。以后不再提这一条 */
function passLine(next = true) {
  const x = cur(),
    K = badOf(sel);
  if (!x) return;
  if (x.weak) {
    x.weak = false;
    x.fix = true;
  }
  const seen = new Set([
    ...(x.seen || '').split(',').filter(Boolean),
    ...K.filter(k => k !== 'none' && k !== 'weak').map(k => seenAs(live_(), k))
  ]);
  if (seen.size) x.seen = [...seen].join();
  after();
  if (next) nextBad();
}
bus.on('edited state times', review);
