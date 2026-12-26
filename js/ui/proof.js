/* 校对听写出来的歌词：点一句放一句，边听边改，回车去下一句。
   每句的 low 记着没把握的字，点一下给出几个备选。改完时间会重新对，所以这里不用管时间 */
const PF_AGAIN = 3; /* 停在一句上时，自动放几遍 */
let pfLeft = 0 /* 这一句还要再放几遍 */,
  pfT = 0,
  pfK = -1; /* 正在给第几个字挑备选 */
const onProof = () => page === 'proof',
  pfLow = x => Object.keys(x.low || {}).map(Number),
  pfCount = () => S.lines.reduce((n, x) => n + pfLow(x).length, 0);
/* 放这一句，放完隔一会儿再来一遍，直到去了下一句或者按了停 */
function pfHear(n = PF_AGAIN) {
  const s = live_();
  clearTimeout(pfT);
  pfLeft = n - 1;
  if (s) start(Math.max(0, s.t - 0.4), Math.min(dur, s.end + 0.15), s.t);
}
function pfHush() {
  clearTimeout(pfT);
  pfLeft = 0;
  stop();
}
bus.on('play', () => {
  if (!onProof()) return;
  pfPlay();
  if (playing || pfLeft < 1) return;
  clearTimeout(pfT);
  pfT = setTimeout(() => onProof() && !playing && pfLeft > 0 && pfHear(pfLeft), 700);
});
function pfPlay() {
  const b = $('pfL').querySelector('.hear');
  if (b) setIcon(b, playing ? 'pause' : 'play', playing ? '停下' : '再听', false);
}
/* 字里没把握的画上橙色 */
function pfText(x) {
  const e = mk('span'),
    K = x.low || {};
  let p = 0;
  toks(x.text).forEach((w, k) => {
    if (!(k in K)) return;
    e.append(x.text.slice(p, w.at), mk('mark', '', w.w));
    p = w.at + w.w.length;
  });
  e.append(x.text.slice(p));
  return e;
}
function pfRow(i) {
  const x = S.lines[i],
    li = mk('li'),
    d = mk('div'),
    s = show.find(q => q.i === i);
  li.dataset.i = i;
  li.append(mk('time', '', s ? listTime(s.t) : ''), d);
  if (i !== sel) {
    d.append(pfText(x));
    return li;
  }
  li.className = 'on';
  const e = mk('input'),
    pick = mk('div', 'pfp'),
    B = mk('div', 'row');
  e.type = 'text';
  e.value = x.text;
  e.setAttribute('aria-label', `第 ${i + 1} 句`);
  e.onfocus = freeze;
  e.oninput = () => {
    if (setText(e.value)) pfChips(pick, e);
    pfSame(d);
    pfHead();
    saveSoon();
  };
  /* 换行、删句时这一格会被拿掉，也会触发一次，那时已经不是这一句了 */
  e.onchange = () => S.lines[i] === x && pfKeep(e);
  e.onkeydown = q => pfKey(q, e);
  for (const [ic, t, fn, tip] of [
    ['play', '再听', () => (playing ? pfHush() : pfHear()), ''],
    ['split', '拆开', () => pfSplit(e), '在光标处拆开，Ctrl + 回车'],
    ['join', '和下句合并', () => pfDo(joinLine), ''],
    ['add', '加一句', () => pfDo(addLine), '中间漏了一句时用'],
    ['del', '删掉', () => pfDrop(), '不是歌词，或者写重了']
  ]) {
    const b = mk('button', 'quiet' + (ic === 'play' ? ' hear' : ''));
    setIcon(b, ic, t, false);
    b.title = tip;
    b.disabled = ic === 'join' && i >= S.lines.length - 1;
    b.onclick = fn;
    B.append(b);
  }
  d.append(e, pick, B);
  pfSame(d);
  pfChips(pick, e);
  return li;
}
/* 这一句里没把握的字，和正在看的那个字的备选 */
function pfChips(box, e) {
  const x = cur(),
    K = pfLow(x),
    T = toks(x.text);
  if (!K.includes(pfK)) pfK = K[0] ?? -1;
  box.replaceChildren();
  box.hidden = pfK < 0;
  if (pfK < 0) return;
  box.append(mk('small', '', '没把握'));
  for (const k of K) {
    const b = mk('button', 'low', T[k].w);
    press(b, k === pfK);
    b.onclick = () => {
      pfK = k;
      pfChips(box, e);
      if (matchMedia('(hover:hover)').matches) {
        e.focus();
        e.setSelectionRange(T[k].at, T[k].at + T[k].w.length);
      }
    };
    box.append(b);
  }
  const alt = [...(x.low[pfK] || '')];
  box.append(mk('small', '', alt.length ? '换成' : ''));
  for (const c of alt) {
    const b = mk('button', '', c);
    b.onclick = () => pfSwap(c);
    box.append(b);
  }
  const ok = mk('button', 'quiet', '没错');
  ok.onclick = () => pfSwap('');
  box.append(ok);
}
/* 副歌唱了好几遍的，改好一句，别的几句一起改。这一句还有没把握的字时先不提 */
function pfSame(d) {
  const old = d.querySelector('.same'),
    I = pfLow(cur()).length ? [] : nearLines(sel);
  if (old) old.remove();
  if (!I.length) return;
  const b = mk('button', 'same', `另外 ${I.length} 句差不多，也改成这样`);
  b.title = I.map(j => `${j + 1}. ${S.lines[j].text}`).join('\n');
  b.onclick = () => {
    const i = sel,
      t = cur().text;
    for (const j of I) {
      setSel(j);
      freeze();
      setText(t);
      thaw();
      S.lines[j].low = {};
    }
    setSel(i);
    after();
    pfList();
    say(`${I.length} 句改好了，不对可以按 Ctrl + Z 退回去。`);
  };
  d.append(b);
}
/* 换成备选的字；c 为空就是原来的没错 */
function pfSwap(c) {
  const x = cur(),
    w = toks(x.text)[pfK],
    was = x.low;
  if (c) {
    freeze();
    setText(x.text.slice(0, w.at) + c + x.text.slice(w.at + 1));
    thaw();
    x.low = was;
  }
  x.low = { ...x.low };
  delete x.low[pfK];
  after();
  pfDraw(sel);
  pfFocus();
}
/* 手上这一句改完了，先收好。清空了就是不要这一句 */
function pfKeep(e) {
  thaw();
  if (!e.value.trim()) return pfDrop();
  after();
}
function pfDo(fn) {
  const r = fn();
  if (typeof r === 'string') {
    say(r);
    return;
  }
  after();
  pfList();
  pfHear();
}
function pfSplit(e) {
  const at = e.selectionStart,
    k = toks(cur().text).findIndex(w => w.at >= at);
  if (k <= 0) say('先把光标点到要拆开的两个字中间。');
  else pfDo(() => splitLine(k));
}
function pfDrop() {
  if (S.lines.length < 2) return;
  dropLines([sel]);
  thaw();
  after();
  pfList();
  pfHear();
}
function pfKey(q, e) {
  if (q.isComposing) return;
  const k = q.key;
  if (k === 'Enter' && (q.ctrlKey || q.metaKey)) pfSplit(e);
  else if (k === 'Enter' || k === 'ArrowDown') pfGo(sel + 1);
  else if (k === 'ArrowUp') pfGo(sel - 1);
  else if (k === 'Escape') playing ? pfHush() : pfHear();
  else if (k === 'Backspace' && !e.selectionStart && !e.selectionEnd && sel > 0) {
    setSel(sel - 1);
    pfDo(joinLine);
  } else return;
  q.preventDefault();
}
const pfHead = () => {
  const n = pfCount();
  $('pfN').textContent = n ? `还有 ${n} 个字没把握` : '';
  press($('pfSlow'), rate < 1);
  press($('pfVox'), !!solo);
  $('pfVox').hidden = !voc;
};
/* 只重画第 i 句 */
function pfDraw(i) {
  const li = $('pfL').children[i];
  if (li) li.replaceWith(pfRow(i));
  pfHead();
  pfPlay();
}
function pfList() {
  $('pfL').replaceChildren(...S.lines.map((_, i) => pfRow(i)));
  pfHead();
  pfPlay();
  pfFocus();
}
/* 手机上不自动弹键盘，挑备选字用不着它 */
function pfFocus() {
  const li = $('pfL').children[sel],
    e = li && li.querySelector('input');
  if (!e) return;
  if (matchMedia('(hover:hover)').matches) e.focus({ preventScroll: true });
  li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function pfGo(i) {
  const e = $('pfL').querySelector('input'),
    was = sel;
  if (e && !e.value.trim()) {
    pfDrop();
    return;
  }
  if (i >= S.lines.length) {
    pfHush();
    $('pfOk').focus();
    return;
  }
  if (i < 0) return;
  setSel(i);
  pfK = -1;
  pfDraw(was);
  pfDraw(i);
  pfFocus();
  pfHear();
}
$('pfL').onclick = e => {
  const li = e.target.closest('li');
  if (li && +li.dataset.i !== sel) pfGo(+li.dataset.i);
};
$('pfSlow').onclick = () => {
  setRate(rate < 1 ? 1 : 0.75);
  pfHead();
  pfHear();
};
$('pfVox').onclick = () => {
  setSolo(solo ? null : voc);
  pfHead();
  if (!playing) pfHear();
};
$('pfX').onclick = () => go('song');
$('pfOk').onclick = () => {
  const n = S.lines.length;
  pfHush();
  draftDone();
  if (n) go('pick');
};
bus.on('step', p => {
  if (p === 'proof') {
    pfK = -1;
    setSel(clamp(sel, 0, S.lines.length - 1));
    pfList();
    pfHear();
    return;
  }
  clearTimeout(pfT);
  pfLeft = 0;
  setRate(+$('rate').value);
});
/* 撤销、重做以后，整个换掉 */
bus.on('refresh', () => {
  if (!onProof()) return;
  if (!S.draft) go('edit');
  else pfList();
});
