/* 跟着点。两种用法：
   one 一句一句来：慢放 → 你按空格 → 自动贴准人声 → 立刻放给你听 → 对了就下一句
   all 从头点到尾：给自动识别不了的歌用 */
let tapSpeed = +mem('lyric-tap-rate') || 0.75,
  lag = +(mem('lyric-tap-lag') ?? 0.06); /* lag：你平时比歌声慢多少秒，会自己学 */
const tapUI = on => {
  $('tapbox').hidden = !on;
  $('app').classList.toggle('tapping', on);
  $('toast').hidden = true;
};
/* 打点时上面那条滚动的波形：竖线是现在，右边是马上要唱的，看着它走过来再按。有分好的人声就画人声 */
const tapW = $('tapWave'),
  t2 = tapW.getContext('2d'),
  TAP_SEE = 4 /* 看得到几秒 */,
  TAP_AT = 0.3; /* 竖线在几成的地方 */
function tapWave() {
  if (!tap) return;
  requestAnimationFrame(tapWave);
  const d = devicePixelRatio || 1,
    w = tapW.clientWidth,
    h = tapW.clientHeight,
    t = now(),
    a = t - TAP_SEE * TAP_AT,
    x_ = q => ((q - a) / TAP_SEE) * w,
    b = solo || voc,
    P = waveNow(b),
    ink = b ? [skin.act, skin.ly] : [skin.wave, skin.wave2];
  if (!w) return;
  if (tapW.width !== Math.round(w * d) || tapW.height !== Math.round(h * d)) {
    tapW.width = Math.round(w * d);
    tapW.height = Math.round(h * d);
  }
  t2.setTransform(d, 0, 0, d, 0, 0);
  t2.clearRect(0, 0, w, h);
  /* 格子钉在歌上，不钉在屏幕上，滚起来才不闪 */
  const n = (3 / w) * TAP_SEE;
  for (let k = Math.floor(a / n); k * n < a + TAP_SEE; k++) {
    const q = k * n;
    if (q < 0 || q >= dur) continue;
    const z = loudIn(P, q, q + n) * (h - 10) + 1;
    t2.fillStyle = ink[q < t ? 1 : 0];
    t2.fillRect(x_(q), (h - z) / 2, 2, z);
  }
  /* 已经按过的 */
  t2.fillStyle = skin.hot;
  for (const q of tapHits()) if (q > a) t2.fillRect(x_(q) - 1, 0, 2, h);
  t2.fillStyle = skin.ink;
  t2.fillRect(w * TAP_AT - 1, 0, 2, h);
}
/* 这一轮按过的每一下在第几秒 */
function tapHits() {
  if (tap.mode === 'one') return tap.at || [];
  const L = S.lines.slice(Math.max(tap.from, tap.i - 3), tap.i + 1);
  return L.flatMap(x => (tap.words ? x.wt || [] : [x.t])).flatMap(q => (q == null ? [] : [q + S.off]));
}
const trusted = x => !S.lines[x.i].weak;
function tapOne(queue) {
  if (tap || working || busy || S.demo) return;
  flush();
  showLine();
  const Q = queue ? queue.slice() : sel >= 0 ? [sel] : [];
  if (!Q.length || !show.some(s => s.i === Q[0])) return;
  setLoop(false);
  hush();
  setTap({ mode: 'one', Q, total: Q.length, done: 0, rate0: +$('rate').value });
  tapUI(true);
  openTap(Q[0]);
  tapWave();
}
function openTap(i) {
  if (sel !== i) select(i, false);
  const n = show.findIndex(s => s.i === i),
    s = show[n],
    before = show.slice(0, n).reverse().find(trusted),
    later = show.slice(n + 1).find(trusted),
    weak = S.lines[i].weak;
  /* 没听清的句子，位置可能差好几秒，所以前后都多放一点 */
  Object.assign(tap, {
    i,
    phase: 'tap',
    W: s.W.map(w => w.w),
    at: [],
    a: weak ? Math.max(before ? lastOf(before.W).t + 0.15 : 0, s.t - 4) : Math.max(show[n - 1] ? show[n - 1].t : 0, s.t - 1.8),
    lim: Math.min(dur - 0.1, weak ? Math.max(s.end + 2, Math.min(later ? later.t + 0.4 : dur, s.end + 8)) : Math.max(s.end, s.t + 2) + 1.2)
  });
  playTap();
}
function playTap(note) {
  tap.phase = 'tap';
  tap.at = [];
  tap.hitAt = 0;
  setRate(tapSpeed);
  tapHint(note || '');
  tapView();
  start(tap.a);
  $('tapPad').focus();
  requestAnimationFrame(tapTick);
}
const tapHint = t => ($('tapHint').textContent = t);
/* 画出这一刻该看到的字和按钮 */
function tapView() {
  const T = tap;
  if (!T) return;
  const N = $('tapNow'),
    box_ = $('tapbox');
  N.textContent = '';
  box_.dataset.phase = T.mode === 'all' ? 'all' : T.phase;
  for (const b of $('tapRate').children) press(b, +b.dataset.r === (T.mode === 'all' ? rate : tapSpeed));
  const btn = (id, t) => {
    $(id).hidden = !t;
    if (t) $(id).textContent = t;
  };
  $('tapStop').hidden = T.mode !== 'all';
  $('tapStop').textContent = T.held ? '继续' : '暂停';
  if (T.mode === 'all') {
    const x = S.lines[T.i],
      p = S.lines[T.i - 1],
      n = S.lines[T.i + 1];
    if (!x) return;
    $('tapT').textContent = `第 ${T.i + 1} 句，共 ${S.lines.length} 句`;
    $('tapPrev').textContent = p ? p.text : '';
    $('tapNext').textContent = n ? n.text : '这是最后一句';
    if (T.words) toks(x.text).forEach((w, k) => N.append(w.sp ? ' ' : '', mk(k === T.k ? 'b' : 'span', k < T.k ? 'hit' : '', w.w)));
    else N.append(mk('b', '', x.text));
    btn('tapUndo', T.k ? '退一个词' : '退回上一句');
    btn('tapAgain', '');
    btn('tapOk', T.i > T.from ? '先到这里' : '');
    if (T.held) tapHint('暂停了。点“继续”接着来，会从前面一两秒放起');
    else tapHint(T.words ? '唱到标出来的词，按空格或点上面' : '唱到这一句的开头，按空格或点上面');
    return;
  }
  const n = show.findIndex(s => s.i === T.i),
    p = show[n - 1],
    q = show[n + 1],
    left = T.Q.length - 1;
  $('tapT').textContent = T.total > 1 ? `第 ${T.done + 1} 句，共 ${T.total} 句` : '';
  $('tapPrev').textContent = T.phase === 'tap' && p ? S.lines[p.i].text : '';
  $('tapNext').textContent = T.phase === 'tap' && q ? S.lines[q.i].text : '';
  const live = T.phase === 'check' ? show[n].W : null,
    t = now();
  T.W.forEach((w, k) => {
    const src_ = toks(S.lines[T.i].text)[k];
    N.append(
      src_ && src_.sp ? ' ' : '',
      mk(
        T.phase === 'tap' && k === T.at.length ? 'b' : 'span',
        T.phase === 'tap' ? (k < T.at.length ? 'hit' : '') : live && live[k].t <= t ? 'hit' : '',
        w
      )
    );
  });
  if (T.phase === 'tap') {
    btn('tapUndo', T.at.length ? '重来' : '从更早开始');
    btn('tapAgain', '');
    btn('tapOk', T.at.length ? '唱完了' : '');
    if (!T.at.length && !$('tapHint').textContent) tapHint('听到第一个词就按空格，一个词按一下，大概准就行');
  } else if (T.phase === 'busy') {
    btn('tapUndo', '');
    btn('tapAgain', '');
    btn('tapOk', '');
    tapHint('正在贴准人声……');
  } else {
    btn('tapUndo', '不对，重来');
    btn('tapAgain', '再听一次');
    btn('tapOk', left ? '对了，下一句' : '对了');
  }
}
function tapTick() {
  const T = tap;
  if (!T || T.mode !== 'one') return;
  const t = now();
  $('tapBar').firstChild.style.width = (T.phase === 'tap' ? clamp((t - T.a) / (T.lim - T.a)) : 0) * 100 + '%';
  if (T.phase === 'tap' && playing) {
    if (!T.at.length && t > T.lim) {
      playTap('没等到你按，再放一遍。听到第一个词就按空格');
      return;
    }
    if (T.at.length && (t - lastOf(T.at) > (T.at.length > 1 ? 5 : 7) || t > dur - 0.2)) {
      finishTap();
      return;
    }
  }
  if (T.phase === 'check') {
    const w = show.find(s => s.i === T.i).W,
      k = w.filter(q => q.t <= t).length;
    if (k !== T.shown) {
      T.shown = k;
      tapView();
    }
  }
  requestAnimationFrame(tapTick);
}
/* 按一下 */
function hit() {
  const T = tap;
  if (T && T.held) {
    holdTap();
    return;
  }
  if (!T || !playing) return;
  const p = $('tapPad');
  p.classList.remove('beat');
  void p.offsetWidth;
  p.classList.add('beat');
  if (T.mode === 'all') {
    hitAll();
    return;
  }
  if (T.phase !== 'tap') return;
  T.at.push(Math.max(0, now() - lag * rate));
  if (T.at.length === 1) tapHint(touchy.matches ? '' : '按多了，按退格退一下');
  if (T.at.length >= T.W.length) finishTap();
  else tapView();
}
/* 点完：点齐了就按每一下的位置去贴；少点了就只信开头和结尾，中间重新听 */
async function finishTap() {
  const T = tap,
    s = show.find(q => q.i === T.i),
    n = T.W.length,
    L = S.lines[T.i],
    at = T.at.slice(),
    whole = at.length === n;
  stop();
  T.phase = 'busy';
  T.end = Date.now();
  tapView();
  let W = at;
  if (!whole) {
    const y = s.W.map(w => syl(w.w)),
      sum = y.reduce((a, b) => a + b, 0),
      z = at.length > 1 ? lastOf(at) : Math.min(T.lim, at[0] + sum * 0.32),
      last = lastOf(y);
    let c = 0;
    W = y.map(v => {
      const t = at[0] + ((z - at[0]) * c) / Math.max(1, sum - last);
      c += v;
      return Math.min(t, z);
    });
  }
  apart(W);
  L.e = null;
  delete L.pin;
  makeRoom(T.i, W[0], lastOf(W));
  place(shot(T.i), W.slice(), null);
  L.heard = true;
  after();
  const ok = await relisten(T.i, {
    hint: W,
    sg: whole ? 0.06 : 0.4,
    shifts: whole ? [0, -0.07, 0.07, -0.14] : [0],
    a: W[0] - (whole ? 0.6 : 0.25),
    b: lastOf(W) + (whole ? 1 : 1.2),
    near: known(L.text),
    quiet: false
  });
  if (tap !== T) return;
  if (ok && whole && n > 2) {
    const now_ = show.find(q => q.i === T.i).W,
      d = at.map((t, k) => t - now_[k].t).sort((a, b) => a - b)[n >> 1] / tapSpeed;
    lag = clamp(lag + d * 0.35, -0.05, 0.35);
    mem('lyric-tap-lag', lag.toFixed(3));
  }
  T.near = await followWeak(T.i);
  if (tap !== T) return;
  tapHint(
    (whole ? '听一下，对不对？' : '你少按了几下，已经按开头和结尾重新听过。对不对？') + (T.near ? `旁边 ${T.near} 句也顺便重新听了。` : '')
  );
  checkTap();
}
function checkTap() {
  const T = tap,
    s = show.find(q => q.i === T.i);
  T.phase = 'check';
  T.shown = -1;
  setRate(1);
  tapView();
  start(Math.max(0, s.t - 0.6), Math.min(dur, lastOf(s.W).t + 0.9), s.t + 0.001);
  $('tapOk').focus();
}
function nextTap() {
  const T = tap;
  const L = S.lines[T.i];
  if (!L.fix || L.weak) {
    mark(L);
    after(true);
  }
  T.done++;
  T.Q.shift();
  while (T.Q.length && !(S.lines[T.Q[0]] && S.lines[T.Q[0]].weak)) {
    T.Q.shift();
    T.done++;
  }
  if (T.Q.length) openTap(T.Q[0]);
  else {
    closeTap();
    say(weakLines().length ? '这一句好了。' : '没听清的句子都处理完了。');
  }
}
function closeTap() {
  const T = tap;
  setTap(null);
  stop();
  setRate(T.rate0);
  tapUI(false);
  if (T.i != null) {
    const s = show.find(q => q.i === T.i);
    if (s) seek(s.t + 0.001);
  }
  refreshState();
  paint();
}

/* 从头点到尾 */
function beginTap(words) {
  flush();
  showLine();
  if (S.lines.some(x => x.t != null)) keepPast('重新打点之前');
  const from = sel > 0 && S.lines.slice(0, sel).every(x => x.t != null) ? sel : 0;
  setTap({ mode: 'all', words, i: from, k: 0, from, rate0: +$('rate').value, old: JSON.stringify(S.lines) });
  for (let i = from; i < S.lines.length; i++) Object.assign(S.lines[i], { t: null, wt: null, end: null, e: null, weak: false });
  setLoop(false);
  build();
  refreshState();
  tapUI(true);
  setRate(tapSpeed < 1 && words ? tapSpeed : 1);
  tapView();
  start(from ? Math.max(0, lastOf(show).t - 0.5) : 0);
  $('tapPad').focus();
  tapWave();
}
function hitAll() {
  const T = tap,
    t = Math.max(0, now() - lag * rate - S.off),
    x = S.lines[T.i];
  T.last = now();
  if (T.words) {
    const n = toks(x.text).length;
    if (!T.k) {
      x.t = t;
      x.wt = Array(n).fill(null);
    }
    x.wt[T.k] = t;
    if (++T.k >= n) {
      T.k = 0;
      T.i++;
    }
  } else {
    x.t = t;
    T.i++;
  }
  x.fix = false;
  build();
  if (T.i >= S.lines.length) endAll();
  else tapView();
}
function endAll() {
  const T = tap,
    old = JSON.parse(T.old),
    n = T.i - T.from;
  for (let i = T.i; i < S.lines.length; i++) S.lines[i] = old[i];
  if (n && T.words && T.k) S.lines[T.i] = old[T.i];
  let p = 0;
  S.lines.forEach((x, i) => {
    if (i >= T.i && x.t != null && x.t < p) Object.assign(x, { t: null, wt: null, e: null });
    if (x.t != null) p = x.t;
  });
  const a = T.from,
    z = T.i - 1;
  T.i = null;
  closeTap();
  if (n) {
    settle(false, a, z);
    if (new Set(S.lines.map(l => l.sec)).size < 2) splitSections(S.lines);
  }
  refresh();
  commit();
  say(n ? `记下了 ${n} 句。` : '没有打点，时间保持不变。');
}
/* 从头打点时停下来歇一会儿，再接着打。接着放时退回一两秒，但不退到打过的词前面去 */
function holdTap() {
  const T = tap;
  T.held = !T.held;
  if (T.held) stop();
  else start(Math.max(T.last || 0, now() - 1.5));
  tapView();
}
/* 按多了，退一下。歌接着放，不用从头来。没有可退的返回假 */
function unhit() {
  const T = tap;
  if (T.mode === 'one') {
    if (T.phase !== 'tap' || !T.at.length) return false;
    T.at.pop();
  } else {
    if (!T.k) return false;
    const x = S.lines[T.i];
    x.wt[--T.k] = null;
    if (!T.k) x.t = x.wt = null;
    build();
  }
  tapView();
  return true;
}
/* 重来：这一句从头打；还没开始打，就从更早的地方放 */
function tapBack() {
  const T = tap;
  if (T.mode === 'one') {
    if (T.phase === 'busy') return;
    if (T.phase === 'tap' && !T.at.length) T.a = Math.max(0, T.a - 3);
    playTap();
    return;
  }
  if (T.words && T.k) T.k = 0;
  else T.i = Math.max(T.from, T.i - 1);
  const x = S.lines[T.i];
  x.t = null;
  x.wt = null;
  T.k = 0;
  build();
  const p = S.lines[T.i - 1];
  T.held = false;
  T.last = p && p.t != null ? Math.max(0, p.t + S.off - 0.3) : 0;
  tapView();
  start(T.last);
}
const quitTap = () => {
  if (!tap) return;
  tap.mode === 'all' ? endAll() : closeTap();
};
bus.on('ended', () => {
  if (!tap) return;
  if (tap.mode === 'one' && tap.phase === 'tap') {
    tap.at.length ? finishTap() : closeTap();
  } else if (tap.mode === 'all') endAll();
});
$('tapPad').onpointerdown = e => {
  e.preventDefault();
  if (tap && tap.phase === 'check') checkTap();
  else hit();
};
$('tapUndo').onclick = () => (tap.mode === 'all' && unhit()) || tapBack();
$('tapStop').onclick = holdTap;
$('tapAgain').onclick = checkTap;
$('tapOk').onclick = () => {
  const T = tap;
  if (T.mode === 'all') endAll();
  else if (T.phase === 'tap') finishTap();
  else nextTap();
};
$('tapEnd').onclick = quitTap;
for (const b of $('tapRate').children)
  b.onclick = () => {
    tapSpeed = +b.dataset.r;
    mem('lyric-tap-rate', tapSpeed);
    if (tap.mode === 'one' && tap.phase === 'tap') playTap();
    else {
      if (tap.mode === 'all') {
        const t = now();
        setRate(tapSpeed);
        if (playing) start(t);
      }
      tapView();
    }
  };
/* 点的时候键盘只归它管 */
function tapKey(e) {
  const c = e.code,
    T = tap;
  if (c === 'Space') {
    e.preventDefault();
    if (e.repeat) return;
    if (T.phase === 'check') {
      if (Date.now() - T.end > 1500) checkTap();
    } else hit();
  } else if (c === 'Backspace') {
    e.preventDefault();
    if (e.shiftKey || !unhit()) tapBack();
  } else if (c === 'KeyP' && T.mode === 'all') {
    if (!e.repeat) holdTap();
  } else if (c === 'Enter' && T.mode === 'one' && T.phase === 'check') {
    e.preventDefault();
    nextTap();
  } else if (c === 'Escape') quitTap();
}
