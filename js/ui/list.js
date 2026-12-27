/* 左边的歌词列表和引导 */
function inList(e) {
  const l = $('list'),
    a = e.offsetTop - l.offsetTop - l.scrollTop;
  return a >= 20 && a + e.offsetHeight + 46 <= l.clientHeight - 20;
}
function reveal(e) {
  const l = $('list');
  if (!inList(e)) l.scrollTo({ top: e.offsetTop - l.offsetTop - l.clientHeight * 0.3, behavior: 'smooth' });
}
/* 放歌时列表跟着唱到的那句走。自己翻到别处去看了就不再拉回来，翻回唱到的那句、点一句或者重新播放，才接着跟 */
let strayed = false;
const stray = () => (strayed = playing);
$('list').addEventListener('wheel', stray, { passive: true });
$('list').addEventListener('touchmove', stray, { passive: true });
/* 按在列表自己身上，就是在拖滚动条 */
$('list').addEventListener('pointerdown', e => e.target === $('list') && stray());
bus.on('play', () => {
  strayed = false;
  const li = $('list').children[onAt];
  if (playing && li) reveal(li);
});
/* 列表只改真正变了的那几行，不整个重画，所以滚动不会被打断 */
let onAt = -1;
/* 时间写到十分之一秒，同一秒里的两句也分得开 */
const listTime = t => fmt(t + 0.0001) + '.' + (Math.floor((t + 0.0001) * 10) % 10);
const headOf = i => {
  const x = S.lines[i];
  if (i && x.sec === S.lines[i - 1].sec) return '';
  return `第 ${[...new Set(S.lines.slice(0, i + 1).map(q => q.sec))].length} 段` + (x.cho ? ' · 副歌' : '');
};
const rowKey = (i, s, h) => {
  const x = S.lines[i];
  return JSON.stringify([
    !s && working,
    withBreaks(x),
    x.tr,
    s && listTime(s.t),
    h,
    x.who != null && S.who[x.who],
    !!x.fix,
    x.em,
    shownPic(s),
    S.pics,
    badOf(i),
    onlyBad
  ]);
};
/* 一句的字，重点词下面画一道线 */
function listText(x) {
  const e = mk('span'),
    v = withBreaks(x);
  let p = 0;
  toks(v).forEach((w, k) => {
    if (!x.em || !x.em[k]) return;
    const u = mk('u', '', w.w);
    u.title = '重点词：' + EM[x.em[k]];
    e.append(v.slice(p, w.at), u);
    p = w.at + w.w.length;
  });
  e.append(v.slice(p));
  return e;
}
/* 画面上真会出来的那个图案：滚动和底部字幕里只出天气 */
const shownPic = s => (rowsOn() && !(s && s.m && SKIES[s.m.put]) ? null : picMark(s));
/* 会出小图案的，后面跟着它的样子；天气写名字。点它去换 */
function markBtn(m) {
  const b = mk('button', 'pm quiet');
  if (m.id) {
    const c = blankPic(40);
    picTo(c, m.id, S.pics);
    b.append(c);
  } else b.append(m.n);
  b.title = `小图案：${m.n}，点这里换`;
  b.setAttribute('aria-label', b.title);
  b.tabIndex = -1;
  return b;
}
function fillRow(li, i, s, h) {
  const x = S.lines[i],
    d = mk('div', 'x'),
    K = badOf(i),
    pic = shownPic(s),
    P = [mk('time', '', s ? listTime(s.t) : '--'), d];
  li.dataset.h = h;
  if (x.who != null && S.who[x.who]) {
    const c = mk('em');
    c.style.background = S.who[x.who].c;
    c.title = S.who[x.who].n;
    d.append(c);
  }
  d.append(listText(x));
  if (x.tr) d.append(mk('small', '', x.tr));
  /* 有译文就跟在译文后面，不多占一行 */
  if (pic) d.lastChild.append(markBtn(pic));
  if (K.length) {
    const w = mk('i', onlyBad ? '' : 'dot', onlyBad ? WHY[K[0]][0] : '');
    w.title = K.map(k => WHY[k][0]).join('，');
    P.push(w);
  } else if (x.fix) {
    const w = mk('b', '', '✓');
    w.title = '已确认';
    P.push(w);
  }
  const m = mk('button', 'lm quiet', '⋯');
  m.title = '分段、副歌、谁唱……';
  m.setAttribute('aria-label', `第 ${i + 1} 句的更多操作`);
  m.tabIndex = -1;
  P.push(m);
  li.replaceChildren(...P);
}
function renderList() {
  const el = $('list'),
    at = new Map(show.map(s => [s.i, s]));
  while (el.children.length > S.lines.length) el.lastChild.remove();
  S.lines.forEach((x, i) => {
    let li = el.children[i];
    if (!li) {
      li = mk('li');
      li.dataset.i = i;
      el.append(li);
    }
    const s = at.get(i),
      h = headOf(i),
      k = rowKey(i, s, h);
    /* 正在这一行里改字，先不重画，不然光标就没了 */
    if (li.dataset.k !== k && !li.contains(edL)) {
      li.dataset.k = k;
      fillRow(li, i, s, h);
    }
    li.classList.toggle('sel', i === sel || also.has(i));
    li.classList.toggle('on', i === onAt);
  });
  el.classList.toggle('only', onlyBad);
  for (const li of el.children) li.classList.toggle('bad', bad.has(+li.dataset.i));
}
bus.on('edited', () => {
  renderList();
  guide();
  paint();
});
bus.on('state', () => {
  renderList();
  guide();
});
bus.on('times bad', renderList);
const markPicks = () => {
  for (const e of $('list').children) e.classList.toggle('sel', +e.dataset.i === sel || also.has(+e.dataset.i));
};
bus.on('picks', markPicks);
bus.on('select', (i, { moved }) => {
  if (moved) markPicks();
  strayed = false;
  const li = $('list').children[i];
  if (li) reveal(li);
});
bus.on('line', i => {
  const was = $('list').children[onAt];
  if (was && inList(was)) strayed = false;
  onAt = i;
  for (const e of $('list').children) {
    const h = +e.dataset.i === i;
    e.classList.toggle('on', h);
    if (h && playing && !tap && !strayed) reveal(e);
  }
});
/* 引导：有事要做才出现，一次只说一件，一行说完 */
function guide() {
  const un = S.lines.length - show.length,
    A = $('gA'),
    B = $('gB'),
    set = (t, a, b, mild) => {
      $('guide').hidden = !t;
      if (!t) return;
      $('gT').textContent = t;
      A.hidden = !a;
      B.hidden = !b;
      A.className = mild ? '' : 'main';
      if (a) [A.textContent, A.onclick] = a;
      if (b) [B.textContent, B.onclick] = b;
    },
    tapFrom = () => {
      setSel(S.lines.findIndex(x => x.t == null));
      beginTap(false);
    };
  if (working) set('正在听这首歌，大约一两分钟。');
  else if (S.demo || !S.lines.length) set('');
  else if (un && !canHear()) set('自动识别只会中文和英文。放一遍歌，唱到哪句按一下空格。', ['开始打点', () => beginTap(false)]);
  else if (un)
    set(
      `还有 ${un} 句没有时间。`,
      un < S.lines.length
        ? ['自动补上', () => autoAlign(null, new Set(S.lines.flatMap((x, i) => (x.t == null ? [i] : []))))]
        : ['自动对时间', () => autoAlign()],
      ['跟唱打点', tapFrom]
    );
  else if (missNow().length) {
    const M = missNow();
    set(M.length > 1 ? `有 ${M.length} 处在唱，但没有歌词。` : `${missText(M[0])} 在唱，但没有歌词。`, ['看看补什么', () => openMiss()], null, true);
  } else if (S.est && canHear() && S.lines.some(x => !x.heard))
    set('每句的时间来自歌词文件，字的时间是估算的。', ['按人声对准每个字', () => autoAlign()], null, true);
  else set('');
}
bus.on('play', guide);
bus.on('job', (s, v) => {
  $('job').hidden = !s;
  $('jobT').textContent = s ? jobText(s, v) : '';
  $('jobP').value = v;
});
$('jobX').onclick = () => {
  cancelRun();
  stopVocals();
  job('');
  refreshState();
  say('已取消。');
};
bus.on('aligned', ({ only, some, n, bad: bad_, kept }) => {
  if (only) {
    say(S.lines.slice(only[0], only[1] + 1).some(l => l.weak) ? '重新听了一遍，还是没听清，建议点“跟唱打点”。' : '重新对好了。');
    previewLine(false, true);
    return;
  }
  if (some) {
    const k = [...some].filter(i => S.lines[i].weak).length;
    say(`没改的句子都没有动，重新听了 ${some.size} 句${k ? `，其中 ${k} 句没听清，跟着点一遍就好` : ''}。`);
    return;
  }
  say(
    bad_ > n * 0.5
      ? '这首歌的人声不太清楚，很多句没听清，可以跟着点一遍。'
      : `对好了 ${n} 句` + (kept ? `，你确认过的 ${kept} 句没有动。` : '。')
  );
  if (!bad_ && onEdit()) start(0);
});
/* 点一下选中；按住 Shift 或 Ctrl 点，一次选好几句。手机上再点一下进去改。双击就在这一行里改字 */
$('list').onmousedown = e => {
  if (e.shiftKey && e.target !== edL) e.preventDefault(); /* 不然会选中一片字 */
};
$('list').onclick = e => {
  const li = e.target.closest('li');
  if (!li || e.target === edL) return;
  const i = +li.dataset.i;
  openRight('line');
  if (e.shiftKey || e.ctrlKey || e.metaKey) pickMore(i, e.shiftKey);
  else if (i !== sel || many()) select(i);
  else openSide('line');
};
$('list').ondblclick = e => {
  const li = e.target.closest('li');
  if (!li || e.target === edL || e.target.closest('.lm') || working || many()) return;
  if (narrow.matches) editNow();
  else editRow(+li.dataset.i, caretAt(li, e));
};
