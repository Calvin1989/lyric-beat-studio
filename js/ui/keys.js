/* 快捷键 */
const KEYS = [
  ['空格', '播放或暂停'],
  ['↑ ↓ 或 Q E', '上一句、下一句'],
  ['Shift + ↑ ↓', '一次选好几句。按住 Shift 或 Ctrl 点歌词、在时间轴上按住 Shift 拖也行，Ctrl + A 全选'],
  ['← → 或 A D', '后退、前进 1 秒，按住 Shift 是 0.1 秒'],
  [', .', '后退、前进一帧，看准卡没卡上'],
  ['T', '跟唱打点：重新对准选中的这句'],
  ['N / K', '下一处待核对；K 是这一处没问题，再看下一处'],
  ['V', '只听人声'],
  ['L', '循环播放选中的一句'],
  ['Enter 或 R', '听选中的一句'],
  ['W / F', '只听这一句的开头、结尾'],
  ['X / C', '选中上一个字、下一个字，到头了接着去旁边那一句'],
  ['[ ]', '选中的句子或一个词，提前、延后 0.05 秒，按住 Shift 是 0.01 秒'],
  ['I / O', '把这一句的开头、结尾放到播放头，边放边按也行'],
  ['Z', '时间轴放大到选中的句子'],
  ['拖动时按住 Alt', '只按你放的位置，不重新听、不吸附'],
  ['S / M', '在播放头拆开这一句、和下一句合并'],
  ['B', '在播放头换一张照片，可以边听边按'],
  ['Delete 或退格', '删除选中的句子，或者点中的照片切换点'],
  ['+ −', '放大、缩小时间轴'],
  ['1 2 3', '这一句由谁唱；0 取消'],
  ['Ctrl + F', '在歌词里查找、替换'],
  ['Ctrl + S', '把项目保存成文件'],
  ['Ctrl + Z / Y', '撤销、重做'],
  ['双击歌词或 F2', '在列表里直接改这一句的字'],
  ['改字时', '回车存下，Shift + 回车换行，Ctrl + 回车从光标处拆成两句，在列表里最前面按退格和上一句合并，Esc 不改了'],
  ['打点时', '空格打一下，退格退一下，Shift + 退格重来，从头打点按 P 暂停'],
  ['Esc', '只留一句选中；关闭导出']
];
$('keys').innerHTML = KEYS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
/* 停下来，走到前一帧或后一帧。一帧多长跟着导出的选择 */
function frameStep(d) {
  const f = is60(kind) ? 60 : 30;
  if (playing) stop();
  seek((Math.round(now() * f) + d) / f);
}
/* 按着不放可以一直走的键：走动、微调、缩放。别的按一次只做一次，不会一路合并、拆句、确认下去 */
const AGAIN = /^(Arrow|Key[QEADXC]$|Comma|Period|Bracket|Equal|Minus|Numpad)/;
let tabbed = false; /* 光标是不是用 Tab 走过来的 */
/* 用 Tab 走到按钮、勾选框上的，空格就是按它；鼠标点过的，空格还是放歌 */
const onKey = e => tabbed && e.target.matches('button,summary,a,[type=checkbox]');
addEventListener('pointerdown', () => (tabbed = false), true);
addEventListener('keydown', e => e.key === 'Tab' && (tabbed = true), true);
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
  if (ctl && c === 'KeyF' && onEdit() && !S.plain) {
    e.preventDefault();
    openFind();
    return;
  }
  if (e.target.closest('input:not([type=range]):not([type=checkbox]),textarea')) return;
  /* 用鼠标选过的下拉框还占着光标，这时按空格是想放歌，不是想再打开它。用 Tab 走过来的不抢 */
  const s = e.target.closest('select');
  if (s) {
    /* 选项正展开着，键盘归它管 */
    if (tabbed || !onWork() || e.target !== s) return;
    s.blur();
  }
  if (c === 'Space' && onKey(e)) return;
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
  if (ctl && c === 'KeyA' && onEdit() && !S.plain && show.length) {
    e.preventDefault();
    pickMany(S.lines.map((_, i) => i));
    return;
  }
  if (!onWork() || ctl || !buf || (c === 'Enter' && e.target.closest('button,li'))) return;
  /* 改句子的键，要看得见句子才管用。宽屏上选中的那句一直在右边；窄屏要开着歌词，或者时间轴 */
  const full = onEdit() && !S.plain,
    two = full && (!narrow.matches || sideOn('list', 'line') || fineOn);
  if (two && sel >= 0 && /^(Digit|Numpad)[0-3]$/.test(c)) {
    e.preventDefault();
    const n = +c.slice(-1);
    setWho(n ? n - 1 : null, true);
    return;
  }
  const up = () => step(-1, e.shiftKey && two),
    down = () => step(1, e.shiftKey && two),
    back = () => seek(now() - (e.shiftKey ? 0.1 : 1)),
    ahead = () => seek(now() + (e.shiftKey ? 0.1 : 1)),
    hear = () => sel >= 0 && hearLine(),
    fine = e.shiftKey ? 0.01 : 0.05,
    drop = () => dropCut() || $('delL').click();
  const f = {
    Space: () => $('play').click(),
    ArrowUp: up,
    ArrowDown: down,
    ArrowLeft: back,
    ArrowRight: ahead,
    Enter: hear,
    /* 左手管走和听，右手一直握着鼠标 */
    KeyQ: up,
    KeyE: down,
    KeyA: back,
    KeyD: ahead,
    KeyR: hear,
    KeyW: () => sel >= 0 && hearHead(),
    KeyF: () => sel >= 0 && hearLine(true),
    Escape: () => (finding ? openFind(false) : page === 'export' ? go('edit') : many() && select(sel, false)),
    Comma: () => frameStep(-1),
    Period: () => frameStep(1),
    ...(full ? { KeyT: () => tapOne(), KeyN: () => nextBad(), KeyV: soloVoice, KeyB: () => $('cutAdd').click() } : {}),
    ...(two
      ? {
          F2: () => editNow(),
          KeyL: () => $('loop').click(),
          KeyK: () => (bad.has(sel) ? passLine() : nextBad()),
          BracketLeft: () => sel >= 0 && shiftLine(-fine),
          BracketRight: () => sel >= 0 && shiftLine(fine),
          KeyI: () => edgeHere(false),
          KeyO: () => edgeHere(true),
          Delete: drop,
          Backspace: drop,
          KeyX: () => stepWord(-1),
          KeyC: () => stepWord(1),
          KeyS: () => $('splitL').click(),
          KeyM: () => $('joinL').click()
        }
      : {}),
    ...(fineOn && full
      ? {
          KeyZ: () => zoomLine(true),
          Equal: () => zoomBy(1.5),
          NumpadAdd: () => zoomBy(1.5),
          Minus: () => zoomBy(1 / 1.5),
          NumpadSubtract: () => zoomBy(1 / 1.5)
        }
      : {})
  }[c];
  if (f && !(e.target.type === 'range' && c.startsWith('Arrow'))) {
    e.preventDefault();
    if (!e.repeat || AGAIN.test(c)) f();
  }
});
addEventListener('keyup', e => {
  if (e.code === 'Space' && (tap || !onKey(e)) && !e.target.closest('input,textarea,select')) e.preventDefault();
});
