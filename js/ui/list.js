/* 第 2 步：歌词列表和引导。选中的一句下面直接出现能做的事 */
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
    const a = mk('textarea'),
      z = mk('input'),
      d = mk('div', 'edit');
    a.value = x.text;
    a.rows = 2;
    a.setAttribute('aria-label', '歌词');
    z.type = 'text';
    z.value = x.tr || '';
    z.placeholder = '翻译（可不填）';
    a.onfocus = freeze;
    a.oninput = () => {
      if (setText(a.value.replace(/\n/g, ' '))) paint();
    };
    z.oninput = () => {
      x.tr = z.value;
      build();
      paint();
    };
    const done = () => {
      setEditing(-1);
      thaw();
      bus.emit('words');
      bus.emit('settled');
      after();
    };
    a.onkeydown = z.onkeydown = e => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        done();
      }
    };
    const b = mk('button', '', '改好了');
    b.onclick = e => {
      e.stopPropagation();
      done();
    };
    d.onclick = e => e.stopPropagation();
    d.append(a, z, b);
    setTimeout(() => a.focus());
    return d;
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
      if (a) {
        A.textContent = a[0];
        A.onclick = a[1];
      }
      if (b) {
        B.textContent = b[0];
        B.onclick = b[1];
      }
    },
    next = ['下一步：选样子', () => goStep(3)];
  if (working) set('正在听这首歌', '会听出每个词唱在哪一秒，大约一两分钟。');
  else if (S.demo) set('这是示例', '点一句歌词可以听。放自己的歌，回到第 1 步。', next);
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
      '跟着歌点一遍，或者重新自动对一次。',
      [
        '跟着点',
        () => {
          setSel(S.lines.findIndex(x => x.t == null));
          beginTap(false);
        }
      ],
      ['重新自动对', () => autoAlign()]
    );
  else if (n)
    set(
      `还有 ${n} 句没听清`,
      '列表里带橙色圆点的就是。你跟着唱按空格，一句十来秒。',
      ['一句一句处理', () => tapOne(weakLines())],
      next
    );
  else
    set('时间都对好了', '从头听一遍，哪句不对就点哪句。', next, [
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
  job('');
  refreshState();
  say('已取消。');
};
bus.on('aligned', ({ only, n, bad, kept }) => {
  if (only) {
    say(S.lines.slice(only[0], only[1] + 1).some(l => l.weak) ? '重新听了一遍，还是没听清，建议“跟着点”。' : '重新对好了。');
    previewLine(false, true);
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
