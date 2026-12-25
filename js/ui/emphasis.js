/* 右边的“重点词”：选中的这一句里点一个词，让它更突出 */
let emAt = -1;
const EM = { big: '放大', line: '描边', glow: '发光', box: '色块' };
for (const [k, n] of [['', '恢复'], ...Object.entries(EM)]) {
  const b = mk('button', '', n);
  b.dataset.v = k;
  b.onclick = () => {
    const x = cur();
    if (emAt < 0 || !x) return;
    x.em = { ...(x.em || {}) };
    if (k) x.em[emAt] = k;
    else delete x.em[emAt];
    after();
    hearLine();
  };
  $('ems').append(b);
}
function emForm() {
  const x = cur(),
    s = live_();
  $('emF').hidden = !s;
  if (!s) return;
  if (emAt >= s.W.length) emAt = -1;
  $('wchips').replaceChildren(
    ...s.W.map((w, k) => {
      const b = mk('button', x.em && x.em[k] ? 'em' : '', w.w);
      press(b, k === emAt);
      b.onclick = () => {
        emAt = k === emAt ? -1 : k;
        emForm();
      };
      return b;
    })
  );
  $('ems').hidden = emAt < 0;
  for (const b of $('ems').children) press(b, ((x.em && x.em[emAt]) || '') === b.dataset.v);
}
bus.on('select', (i, { moved }) => {
  if (moved) emAt = -1;
  emForm();
});
bus.on('step edited', emForm);
