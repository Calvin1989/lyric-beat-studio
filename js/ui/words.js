/* 改一句歌词的字和译文。回车存下，Esc 不改了。第 2 步的列表和第 3 步都用它。改字时，没改的词时间不变 */
function textEditor(x, end) {
  const was = JSON.stringify(x);
  const a = mk('textarea'),
    z = mk('input'),
    d = mk('div', 'edit'),
    b = mk('button', '', '改好了');
  a.value = x.text;
  a.rows = 2;
  a.setAttribute('aria-label', '歌词');
  z.type = 'text';
  z.value = x.tr || '';
  z.placeholder = '翻译（可不填）';
  z.setAttribute('aria-label', '翻译');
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
    end();
    thaw();
    bus.emit('words');
    bus.emit('settled');
    after();
  };
  /* 不改了：字、译文、每个字的时间都放回打开时的样子 */
  const drop = () => {
    for (const k in x) delete x[k];
    Object.assign(x, JSON.parse(was));
    end();
    thaw();
    build();
    bus.emit('edited');
  };
  a.onkeydown = z.onkeydown = e => {
    /* 输入法正在选词，回车和 Esc 是给输入法的 */
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    e.key === 'Enter' ? done() : drop();
  };
  b.onclick = e => {
    e.stopPropagation();
    done();
  };
  d.onclick = e => e.stopPropagation();
  d.append(a, z, b);
  setTimeout(() => a.focus());
  return d;
}
