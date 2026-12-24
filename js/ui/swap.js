/* 换音源的按钮和换完的提示 */
$('swapBtn').onclick = () => {
  $('mPrj').hidePopover();
  if (!busy) $('fSwap').click();
};
$('fSwap').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const d = await readSong(f);
  if (!d) return;
  const r = await swapSong(d);
  if (!r) {
    say('没有换成，现在的项目没有动。可能是浏览器空间不够，先“保存成文件”再试。', 1);
    return;
  }
  if (r.d == null) {
    openTwo('换好了，但两个音源差别比较大，没法自动对上。跟着听一下头尾，就能对齐。');
    return;
  }
  say(
    (Math.abs(r.d) > 0.02 ? `换好了。新音源${r.d > 0 ? '晚' : '早'}了 ${Math.abs(r.d).toFixed(2)} 秒，歌词已经跟着挪好。` : '换好了，时间正好对得上。') +
      '原来的收进了“我的项目”。',
    1
  );
};
bus.on('state edited', () => ($('swapBtn').disabled = S.demo || !buf || !S.lines.length || working));
