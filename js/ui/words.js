/* 改一句歌词的字和译文。第 2 步的列表和第 3 步都用它。改字时，没改的词时间不变 */
function textEditor(x, end) {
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
  a.onkeydown = z.onkeydown = e => {
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      done();
    }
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
