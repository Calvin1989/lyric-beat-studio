/* 首页：选一首歌、挑一种风格开始、看示例。“我的项目”在 mine.js */
let wantStyle = ''; /* 从哪一种风格开始的。没选就按歌词挑 */
for (const T of STYLES) {
  const b = mk('button', 'cd'),
    i = mk('img');
  i.src = `img/${T.id}.webp`;
  i.alt = '';
  i.width = 480;
  i.height = 270;
  i.fetchPriority = 'high';
  b.append(i, mk('b', '', T.n), mk('small', '', T.use));
  b.onclick = () => {
    wantStyle = T.id;
    $('fSong').click();
  };
  $('shots').append(b);
}
/* 十四张小图先到，再去下两兆的样片，网慢时才不会一直空着一排灰块。最多等六秒 */
const shotsIn = Promise.race([Promise.allSettled([...$('shots').querySelectorAll('img')].map(i => i.decode())), new Promise(ok => setTimeout(ok, 6000))]);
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
  openNew();
  start(0);
};
/* 退出示例：回到首页，自己的歌原样放回来 */
async function quitDemo() {
  if (busy) return;
  await leaveDemo();
  go('home');
}
bus.on('leave', quitDemo);
