/* “整个视频”里的显示方式：一句一屏、滚动、KTV、底部字幕 */
const MODE_ART = {
  '': '<b></b><b class="s"></b>',
  roll: '<u></u><b></b><u></u><u></u>',
  left: '<u class="l"></u><b class="l"></b><u class="l"></u><u class="l"></u>',
  ktv: '<b class="k"></b><b class="k r"></b>',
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
function modeForm() {
  if (!onEdit()) return;
  for (const b of $('modes').children) press(b, b.dataset.v === S.mode);
  $('fxBox').hidden = rowsOn();
  $('fxN').hidden = !rowsOn();
  $('modeN').hidden = !rowsOn();
  $('modeN').textContent =
    S.mode === 'sub'
      ? '一句一条放在下面，唱到的字会变色。适合用自己的视频当背景。'
      : S.mode === 'ktv'
        ? '两行交替，总能看到下一句，开口前有三个点数拍子。适合跟唱，配伴奏版更像 KTV。'
        : '像播放器那样往上滚，唱到的字会变亮。逐句的动画只在一句一屏时起作用。';
}
bus.on('step edited', modeForm);
