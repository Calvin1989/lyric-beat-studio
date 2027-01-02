/* 首页：选一首歌、挑一种风格开始、看示例。“我的项目”在 mine.js */
let wantStyle = ''; /* 从哪一种风格开始的。没选就按歌词挑 */
for (const T of STYLES) {
  const b = mk('button', 'cd'),
    i = mk('img');
  i.src = `img/${T.id}.webp`;
  i.alt = '';
  i.width = 480;
  i.height = 270;
  i.loading = 'lazy';
  b.append(i, mk('b', '', T.n), mk('small', '', T.use));
  b.onclick = () => {
    wantStyle = T.id;
    $('fSong').click();
  };
  $('shots').append(b);
}
$('pickSong').onclick = () => {
  wantStyle = '';
  $('fSong').click();
};
/* 示例 */
$('demoBtn').onclick = async () => {
  $('demoBtn').disabled = true;
  const ok = await openDemo().catch(() => false);
  $('demoBtn').disabled = false;
  if (!ok) return;
  openSide('list');
  start(0);
};
/* 退出示例：回到首页，自己的歌原样放回来 */
async function quitDemo() {
  if (busy) return;
  await leaveDemo();
  go('home');
}
$('demoX').onclick = quitDemo;
bus.on('leave', quitDemo);
bus.on('state', () => ($('demoX').hidden = !S.demo));
