/* 校对歌词：列表和引导。选中的一句下面直接出现能做的事 */
function reveal(e) {
  const l = $('list'),
    a = e.offsetTop - l.offsetTop,
    h = l.clientHeight;
  if (a < l.scrollTop + 20 || a + e.offsetHeight + 46 > l.scrollTop + h - 20)
    l.scrollTo({ top: a - h * 0.3, behavior: 'smooth' });
}
function actions(x) {
  const r = mk('div', 'act'),
    add = (icon, name, fn, cls) => {
      const b = mk('button', cls);
      setIcon(b, icon, name, false);
      b.onclick = e => {
        e.stopPropagation();
        fn();
      };
      r.append(b);
      return b;
    };
  if (editing === sel) {
    return textEditor(x, () => setEditing(-1));
  }
  add('play', '听', () => hearLine());
  const t = add('tap', '跟着点', () => tapOne(), x.weak ? 'main' : '');
  t.disabled = working || S.demo;
  if (x.weak) add('ok', '没问题', passLine);
  add('pen', '改字', () => {
    stop();
    setEditing(sel);
    renderList();
  });
  return r;
}
/* 列表只改真正变了的那几行，不整个重画，所以滚动、展开、输入都不会被打断 */
let onAt = -1;
const rowKey = i => {
  const x = S.lines[i],
    s = show.find(q => q.i === i),
    first = !!i && x.sec !== S.lines[i - 1].sec;
  return JSON.stringify([
    x.text,
    x.tr,
    s && fmt(s.t),
    first,
    !!x.cho && (first || !i),
    x.who != null && S.who[x.who],
    !!x.weak,
    !!x.fix
  ]);
};
function fillRow(li, i) {
  const x = S.lines[i],
    s = show.find(q => q.i === i),
    first = !!i && x.sec !== S.lines[i - 1].sec,
    d = mk('div', 'x'),
    P = [mk('time', '', s ? fmt(s.t) : '未定'), d];
  li.classList.toggle('new', first);
  li.classList.toggle('cho', !!x.cho && (first || !i));
  if (x.who != null && S.who[x.who]) {
    const c = mk('em');
    c.style.background = S.who[x.who].c;
    c.title = S.who[x.who].n;
    d.append(c);
  }
  d.append(mk('span', '', x.text));
  if (x.tr) d.append(mk('small', '', x.tr));
  if (x.weak && s) {
    const w = mk('i');
    w.title = '没听清，建议跟着点一遍';
    P.push(w);
  } else if (x.fix) {
    const w = mk('b', '', '✓');
    w.title = '已确认';
    P.push(w);
  }
  for (const e of [...li.children]) if (!e.classList.contains('fold')) e.remove();
  li.prepend(...P);
}
/* 选中的一句，下面展开能做的事；离开时收起来 */
function foldRow(li, i) {
  const x = S.lines[i],
    want = i === sel && !working && show.some(q => q.i === i),
    old = li.querySelector('.fold:not(.off)'),
    key = want ? JSON.stringify([editing === i, !!x.weak, !!S.demo]) : '';
  if (old && old.dataset.k === key) return;
  if (old) {
    if (want) old.remove();
    else {
      old.classList.add('off');
      old.inert = true;
      setTimeout(() => old.remove(), calm.matches ? 0 : 240);
    }
  }
  if (!want) return;
  const f = mk('div', 'fold' + (old ? ' flat' : ''));
  f.dataset.k = key;
  f.append(actions(x));
  li.append(f);
}
function renderList() {
  const el = $('list');
  while (el.children.length > S.lines.length) el.lastChild.remove();
  S.lines.forEach((x, i) => {
    let li = el.children[i];
    if (!li) {
      li = mk('li');
      li.dataset.i = i;
      el.append(li);
    }
    const k = rowKey(i);
    if (li.dataset.k !== k) {
      li.dataset.k = k;
      fillRow(li, i);
    }
    li.classList.toggle('sel', i === sel);
    li.classList.toggle('on', i === onAt);
    foldRow(li, i);
  });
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
bus.on('times', renderList);
bus.on('select', (i, { moved, go }) => {
  if (moved || go) renderList();
  const li = $('list').children[i];
  if (li) reveal(li);
});
bus.on('line', i => {
  onAt = i;
  for (const e of $('list').children) {
    const h = +e.dataset.i === i;
    e.classList.toggle('on', h);
    if (h && playing && !tap) reveal(e);
  }
});
/* 引导：每个时刻只说一件该做的事 */
function guide() {
  if (stepNo !== 2) return;
  const n = weakLines().length,
    un = S.lines.length - show.length,
    A = $('gA'),
    B = $('gB'),
    set = (t, p, a, b) => {
      $('gT').textContent = t;
      $('gP').textContent = p;
      A.hidden = !a;
      B.hidden = !b;
      A.className = a && a !== next ? 'main' : '';
      if (a) {
        A.textContent = a[0];
        A.onclick = a[1];
      }
      if (b) {
        B.textContent = b[0];
        B.onclick = b[1];
      }
    },
    next = ['去设计画面', () => goStep(3)];
  if (working) set('正在听这首歌', '会听出每个词唱在哪一秒，大约一两分钟。');
  else if (S.demo) set('这是示例', '点一句歌词可以听。想放自己的歌，点右上角的“退出示例”。', next);
  else if (un && !canHear())
    set(
      '这首歌要你跟着点',
      '自动识别只会中文和英文歌。放一遍，唱到哪句按一下空格，时间就记下来了。',
      ['开始', () => beginTap(false)],
      show.length ? next : null
    );
  else if (un)
    set(
      `还有 ${un} 句没有时间`,
      un < S.lines.length ? '列表里写着“未定”的就是。让它只听这几句，别的不动。' : '跟着歌点一遍，或者重新自动对一次。',
      un < S.lines.length
        ? ['自动补上', () => autoAlign(null, new Set(S.lines.flatMap((x, i) => (x.t == null ? [i] : []))))]
        : ['自动对时间', () => autoAlign()],
      [
        '跟着点',
        () => {
          setSel(S.lines.findIndex(x => x.t == null));
          beginTap(false);
        }
      ]
    );
  else if (n)
    set(
      `还有 ${n} 句没听清`,
      '列表里带橙色圆点的就是。你跟着唱按空格，一句十来秒。',
      ['一句一句处理', () => tapOne(weakLines())],
      next
    );
  else if (S.est && canHear())
    set('每句的时间有了', '句子里每个字唱在哪是估的。想让字也踩准，就让它听一遍人声。', next, ['对准每个字', () => autoAlign()]);
  else
    set('时间都对好了', '从头听一遍，哪句不对就点哪句。都对了就去设计画面。', next, [
      playing ? '暂停' : '从头听',
      () => {
        playing ? stop() : start(0);
        paint();
      }
    ]);
}
bus.on('play', guide);
bus.on('job', (s, v) => {
  $('job').hidden = !s;
  $('jobT').textContent = s ? `${s} ${Math.round(v * 100)}%` : '';
  $('jobP').value = v;
});
$('jobX').onclick = () => {
  cancelRun();
  stopVocals();
  job('');
  refreshState();
  say('已取消。');
};
bus.on('aligned', ({ only, some, n, bad, kept }) => {
  if (only) {
    say(S.lines.slice(only[0], only[1] + 1).some(l => l.weak) ? '重新听了一遍，还是没听清，建议“跟着点”。' : '重新对好了。');
    previewLine(false, true);
    return;
  }
  if (some) {
    const k = [...some].filter(i => S.lines[i].weak).length;
    say(`没改的句子都没有动，重新听了 ${some.size} 句${k ? `，其中 ${k} 句没听清，跟着点一遍就好` : ''}。`);
    return;
  }
  say(
    bad > n * 0.5
      ? '这首歌的人声不太清楚，很多句没听清，可以跟着点一遍。'
      : `对好了 ${n} 句` + (kept ? `，你确认过的 ${kept} 句没有动。` : '。')
  );
  if (!bad) start(0);
});
function passLine() {
  const x = cur();
  x.weak = false;
  x.fix = true;
  after();
  nextWeak();
}
function nextWeak() {
  const n = S.lines.length;
  for (let k = 1; k <= n; k++) {
    const i = (Math.max(sel, -1) + k) % n;
    if (S.lines[i].weak && S.lines[i].t != null) {
      select(i);
      hearLine();
      return;
    }
  }
  say('没听清的句子都处理完了。');
}
$('list').onclick = e => {
  const li = e.target.closest('li');
  if (li) {
    const i = +li.dataset.i;
    if (i !== sel || editing < 0) select(i);
  }
};
$('list').ondblclick = e => {
  const li = e.target.closest('li'),
    s = li && !e.target.closest('.act,.edit') && show.find(q => q.i === +li.dataset.i);
  if (s) start(Math.max(0, s.t - 0.3));
};
