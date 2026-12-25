/* 改这一句的字：在列表里双击，就在那一行改；右边也能改，还能写译文。改字时，没改的词时间不变。
   回车或者点别处就算改好，Esc 不改了。edL 是列表里那一格，平时不在页面上 */
const edT = $('edT'),
  edR = $('edR'),
  edL = mk('textarea', 'le'),
  edB = [edT, edR, edL];
edL.rows = 1;
edL.setAttribute('aria-label', '歌词，回车存下，Shift 加回车拆成两句');
let edX = null /* 正在改哪一句 */,
  edWas = '',
  endEdit = null;
bus.on('flush', () => endEdit && endEdit());
function beginEdit() {
  const x = cur();
  if (!x || edX === x) return;
  flush();
  stop();
  edX = x;
  edWas = JSON.stringify(x);
  freeze();
  endEdit = doneEdit;
}
function doneEdit() {
  const x = edX;
  edX = endEdit = null;
  closeRow();
  thaw();
  if (!x || JSON.stringify(x) === edWas) {
    fillEdit();
    return;
  }
  bus.emit('words');
  bus.emit('settled');
  after();
}
/* 不改了：字、译文、每个字的时间都放回打开时的样子 */
function dropEdit() {
  const x = edX;
  edX = endEdit = null;
  closeRow();
  if (!x) return;
  for (const k in x) delete x[k];
  Object.assign(x, JSON.parse(edWas));
  thaw();
  build();
  bus.emit('edited');
  persist();
}
function fillEdit() {
  if (edX) return;
  const x = cur();
  edT.value = x ? withBreaks(x) : '';
  edR.value = x ? x.tr || '' : '';
  edT.disabled = edR.disabled = working;
}
for (const e of edB) {
  e.onfocus = beginEdit;
  e.onblur = q => {
    if (edX && !edB.includes(q.relatedTarget)) doneEdit();
  };
}
edT.oninput = edL.oninput = e => {
  if (!edX) beginEdit();
  if (e.target === edL) edT.value = edL.value;
  const { text, br } = takeBreaks(e.target.value);
  if (!setText(text, br)) return;
  paint();
  saveSoon();
};
edR.oninput = () => {
  if (!edX) beginEdit();
  if (!edX) return;
  edX.tr = edR.value;
  build();
  paint();
  saveSoon();
};
/* 在光标处换行 */
function breakHere(e) {
  e.focus();
  e.setRangeText('\n', e.selectionStart, e.selectionEnd, 'end');
  e.dispatchEvent(new Event('input'));
}
/* 点按钮时光标要留在原来的地方 */
$('edBr').onpointerdown = e => e.preventDefault();
$('edBr').onclick = () => breakHere(edT);
edT.onkeydown =
  edR.onkeydown =
  edL.onkeydown =
    e => {
      /* 输入法正在选词，回车和 Esc 是给输入法的 */
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter' && e.target !== edR && (e.altKey || (e.shiftKey && e.target === edT))) {
        e.preventDefault();
        e.stopPropagation();
        breakHere(e.target);
        return;
      }
      if (e.target === edL && !e.repeat) {
        const a = edL.selectionStart;
        if (e.key === 'Enter' && e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          splitAt(a);
          return;
        }
        if (e.key === 'Backspace' && a === 0 && edL.selectionEnd === 0 && edL.value.trim() && sel > 0) {
          e.preventDefault();
          e.stopPropagation();
          joinUp();
          return;
        }
      }
      if (e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') dropEdit();
      e.target.blur();
    };
/* 在列表的第 i 行里改字。at 光标放在第几个字，不给就全选 */
function editRow(i, at) {
  if (working || busy || tap || !S.lines[i]) return;
  openSide('list');
  if (i !== sel) select(i, false);
  flush();
  const li = $('list').children[i];
  li.querySelector('.x > span').after(edL, mk('p', 'leh', '回车存下，Alt + 回车换行，Shift + 回车拆成两句，Esc 不改了'));
  li.classList.add('ed');
  edL.value = withBreaks(cur());
  edL.focus();
  if (at == null) edL.select();
  else edL.setSelectionRange(at, at);
}
function closeRow() {
  const li = edL.closest('li');
  if (!li) return;
  li.classList.remove('ed');
  li.querySelector('.leh').remove();
  edL.remove();
}
/* 双击时鼠标落在第几个字上 */
function caretAt(li, e) {
  const p = document.caretPositionFromPoint?.(e.clientX, e.clientY),
    s = li.querySelector('.x > span');
  return p && s.contains(p.offsetNode) ? p.offset : s.textContent.length;
}
/* 从光标处拆成两句，光标落在后一句的开头。光标在一个英文词中间，就从这个词后面拆 */
function splitAt(a) {
  doneEdit();
  const x = cur(),
    s = live_();
  if (!s) {
    say('这一句还没有时间，先对好时间再拆开。');
    return;
  }
  let p = 0;
  const v = withBreaks(x),
    T = toks(x.text).map(w => {
      const q = v.indexOf(w.w, p);
      p = q + w.w.length;
      return q;
    }),
    k = T.findIndex(q => q >= a);
  if (k <= 0) {
    say('把光标放在两个词中间，再按 Shift + 回车拆开。');
    editRow(sel, a);
    return;
  }
  splitLine(k);
  setWord(-1);
  after();
  editRow(sel + 1, 0);
}
/* 在一句的最前面按退格：和上一句合并，光标停在接上的地方 */
function joinUp() {
  doneEdit();
  select(sel - 1, false);
  const n = withBreaks(cur()).length;
  setWord(-1);
  joinLine();
  after();
  editRow(sel, n);
}
/* 菜单、F2、新加一句：宽屏就在列表里改，窄屏去“调整”里改 */
function editNow() {
  if (!narrow.matches) {
    editRow(sel);
    return;
  }
  openSide('line');
  openRight('line');
  edT.focus();
  edT.select();
}
bus.on('edited select state', fillEdit);
