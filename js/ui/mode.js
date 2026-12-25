/* “整个视频”里的显示方式（一句一屏、滚动、底部字幕），以及字的颜色、描边、大小。都对整首歌生效 */
const MODE_ART = {
  '': '<b></b><b class="s"></b>',
  roll: '<u></u><b></b><u></u><u></u>',
  left: '<u class="l"></u><b class="l"></b><u class="l"></u><u class="l"></u>',
  sub: '<b class="f"></b>'
};
for (const k in MODES) {
  const b = mk('button', 'mode m-' + (k || 'one'));
  b.dataset.v = k;
  b.innerHTML = `<i>${MODE_ART[k]}</i>`;
  b.append(MODES[k]);
  b.onclick = () => {
    if (S.mode === k) return;
    melt();
    S.mode = k;
    cache.clear();
    after();
    bus.emit('look');
    showOff();
  };
  $('modes').append(b);
}
/* 颜色：勾上才用自己定的。拖颜色时预览跟着变，松手才记一步 */
const live4 = (id, set) => {
  $(id).oninput = e => {
    set(e.target.value);
    cache.clear();
    paint();
  };
  $(id).onchange = () => {
    after();
    bus.emit('look');
  };
};
/* 选了颜色就算数，不用先打勾。旁边的按钮放回原来的 */
live4('inkC', v => (S.ink.c = v));
live4('rimC', v => (S.ink.o = v));
for (const [id, key] of [
  ['inkNo', 'c'],
  ['rimNo', 'o']
])
  $(id).onclick = () => {
    melt();
    S.ink[key] = '';
    cache.clear();
    after();
    bus.emit('look');
  };
live4('rimW', v => {
  S.ink.w = +v;
  if (!S.ink.o) S.ink.o = $('rimC').value;
});
live4('inkS', v => {
  S.ink.s = +v;
  $('inkSv').textContent = Math.round(v * 100) + '%';
});
$('inkC').value = '#ffd84d';
$('rimC').value = '#1a1016';
function modeForm() {
  if (!onEdit()) return;
  for (const b of $('modes').children) press(b, b.dataset.v === S.mode);
  $('fxBox').hidden = rowsOn();
  $('fxN').hidden = !rowsOn();
  $('modeN').hidden = !rowsOn();
  $('modeN').textContent =
    S.mode === 'sub'
      ? '一句一条放在下面，唱到的字会变色。适合用自己的视频当背景。'
      : '像播放器那样往上滚，唱到的字会变亮。逐句的动画只在一句一屏时起作用。';
  $('inkNo').hidden = !S.ink.c;
  $('rimNo').hidden = !S.ink.o;
  if (S.ink.c) $('inkC').value = S.ink.c;
  if (S.ink.o) $('rimC').value = S.ink.o;
  $('rimW').value = S.ink.w;
  $('inkS').value = S.ink.s;
  $('inkSv').textContent = Math.round(S.ink.s * 100) + '%';
}
bus.on('step edited', modeForm);
