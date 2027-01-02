/* 启动：有上次没做完的就接着做，没有就停在首页 */
bus.on('opened', () => (S.lines.length && !draftOf() ? toEdit() : go('song')));
/* 上次开着哪一栏、停在哪一句、放到几秒 */
const AT = 'lyric-at',
  keepAt = () => {
    if (!S.demo && S.file) mem(AT, JSON.stringify({ f: S.file, side, i: sel, p: now() }));
  };
addEventListener('pagehide', keepAt);
document.addEventListener('visibilitychange', () => document.hidden && keepAt());
function goBack() {
  let a = null;
  try {
    a = JSON.parse(mem(AT));
  } catch (e) {}
  if (!a || a.f !== S.file) a = {};
  go('edit');
  if (SIDES[a.side] && !S.plain) openSide(a.side);
  if (S.lines[a.i]) select(a.i, false);
  cue(clamp(a.p || 0, 0, dur));
  paint();
}
/* 微信、抖音这些软件里打开的网页存不了文件，先说 */
$('inside').hidden = !/MicroMessenger|QQ\/|aweme|Weibo|XiaoHongShu|xhsdiscover/i.test(navigator.userAgent);
async function boot() {
  sweepGone();
  let old = null;
  try {
    old = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {}
  if (!old || !old.file) {
    await restore();
    go('home');
    return;
  }
  $('bootT').textContent = `正在打开“${nameOf(old)}”`;
  const ok = await restore();
  if (page !== 'boot') return; /* 等的时候已经拖了别的歌进来 */
  /* 歌找不到了，或者有改了还没更新的歌词，先停在歌曲和歌词那一页让人看见 */
  if (ok && show.length && !draftOf()) goBack();
  else if (S.file) go('song');
  else go('home');
}
boot();
