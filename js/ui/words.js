/* 改这一句的字和译文，就在“本句”里直接改。改字时，没改的词时间不变。
   回车或者点别处就算改好，Esc 不改了 */
const edT = $('edT'),
  edR = $('edR');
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
  edT.value = x ? x.text : '';
  edR.value = x ? x.tr || '' : '';
  edT.disabled = edR.disabled = working;
}
edT.onfocus = edR.onfocus = beginEdit;
edT.onblur = edR.onblur = e => {
  if (e.relatedTarget !== edT && e.relatedTarget !== edR && edX) doneEdit();
};
edT.oninput = () => {
  if (!edX) beginEdit();
  if (!setText(edT.value.replace(/\n/g, ' '))) return;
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
edT.onkeydown = edR.onkeydown = e => {
  /* 输入法正在选词，回车和 Esc 是给输入法的 */
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key !== 'Enter' && e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  if (e.key === 'Escape') dropEdit();
  e.target.blur();
};
/* 从列表里双击、新加一句时，直接把光标放进来 */
function editNow() {
  if (page !== 'lyrics') go('lyrics');
  setM('line');
  edT.focus();
  edT.select();
}
bus.on('edited select state', fillEdit);
