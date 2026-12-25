/* 快捷键 */
const KEYS = [
  ['空格', '播放或暂停'],
  ['↑ ↓', '上一句、下一句'],
  ['← →', '后退、前进 1 秒，按住 Shift 是 0.1 秒'],
  ['T', '跟唱打点：重新对准选中的这句'],
  ['N', '下一处待核对'],
  ['L', '循环播放选中的一句'],
  ['Enter', '听选中的一句'],
  ['[ ]', '选中的一句或一个词，提前、延后 0.05 秒'],
  ['I / O', '把这一句的开头、结尾放到播放头，边放边按也行'],
  ['Z', '时间轴放大到选中的句子'],
  ['拖动时按住 Alt', '只按你放的位置，不重新听、不吸附'],
  ['S / M', '在播放头拆开这一句、和下一句合并'],
  ['Delete 或退格', '删除选中的一句'],
  ['+ −', '放大、缩小时间轴'],
  ['1 2 3', '这一句由谁唱；0 取消'],
  ['Ctrl + F', '在歌词里查找、替换'],
  ['Ctrl + S', '把项目保存成文件'],
  ['Ctrl + Z / Y', '撤销、重做'],
  ['双击歌词或 F2', '在列表里直接改这一句的字'],
  ['改字时', '回车存下，Shift + 回车从光标处拆成两句，在最前面按退格和上一句合并，Esc 不改了'],
  ['Esc', '从导出返回编辑']
];
$('keys').innerHTML = KEYS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
$('help').onclick = () => $('dHelp').showModal();
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open],.menu:popover-open')) return;
  const c = e.code,
    ctl = e.ctrlKey || e.metaKey;
  if (tap) {
    tapKey(e);
    return;
  }
  if (busy) return;
  if (ctl && c === 'KeyF' && buf && S.lines.length && onWork() && page !== 'export') {
    e.preventDefault();
    openFind();
    return;
  }
  if (e.target.closest('input:not([type=range]):not([type=checkbox]),textarea,select')) return;
  if (ctl && c === 'KeyZ') {
    e.preventDefault();
    travel(e.shiftKey ? 1 : -1);
    return;
  }
  if (ctl && c === 'KeyY') {
    e.preventDefault();
    travel(1);
    return;
  }
  if (ctl && c === 'KeyS') {
    e.preventDefault();
    saveProject();
    return;
  }
  if (!onWork() || ctl || !buf || (c === 'Enter' && e.target.closest('button,li'))) return;
  /* 改句子的键，要看得见句子才管用。宽屏上选中的那句一直在右边；窄屏要开着歌词，或者时间轴 */
  const two = onEdit() && (!narrow.matches || page === 'lyrics' || fineOn);
  if (two && sel >= 0 && /^(Digit|Numpad)[0-3]$/.test(c)) {
    e.preventDefault();
    const n = +c.slice(-1);
    setWho(n ? n - 1 : null, true);
    return;
  }
  const f = {
    Space: () => {
      if (!e.repeat) $('play').click();
    },
    ArrowUp: () => step(-1),
    ArrowDown: () => step(1),
    ArrowLeft: () => seek(now() - (e.shiftKey ? 0.1 : 1)),
    ArrowRight: () => seek(now() + (e.shiftKey ? 0.1 : 1)),
    Enter: () => sel >= 0 && hearLine(),
    Escape: () => (finding ? openFind(false) : page === 'export' && goBackEdit()),
    ...(onEdit() ? { KeyT: () => tapOne(), KeyN: () => nextBad() } : {}),
    ...(two
      ? {
          F2: () => editNow(),
          KeyL: () => $('loop').click(),
          BracketLeft: () => sel >= 0 && shiftLine(-0.05),
          BracketRight: () => sel >= 0 && shiftLine(0.05),
          KeyI: () => edgeHere(false),
          KeyO: () => edgeHere(true),
          Delete: () => $('delL').click(),
          Backspace: () => $('delL').click()
        }
      : {}),
    ...(fineOn
      ? {
          KeyZ: () => zoomLine(true),
          KeyS: () => $('splitL').click(),
          KeyM: () => $('joinL').click(),
          Equal: () => zoomBy(1.5),
          NumpadAdd: () => zoomBy(1.5),
          Minus: () => zoomBy(1 / 1.5),
          NumpadSubtract: () => zoomBy(1 / 1.5)
        }
      : {})
  }[c];
  if (f && !(e.target.type === 'range' && c.startsWith('Arrow'))) {
    e.preventDefault();
    f();
  }
});
addEventListener('keyup', e => {
  if (e.code === 'Space' && !e.target.closest('input,textarea,select')) e.preventDefault();
});
