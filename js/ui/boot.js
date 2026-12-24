/* 启动：有上次没做完的就接着做，没有就停在开始页 */
bus.on('opened', () => go(ready() ? 'film' : S.lines.length ? 'lyrics' : 'home'));
/* 上次停在哪一页、哪一句、放到几秒 */
const AT = 'lyric-at',
  keepAt = () => {
    if (!S.demo && S.file) mem(AT, JSON.stringify({ f: S.file, s: page, i: sel, p: now() }));
  };
addEventListener('pagehide', keepAt);
document.addEventListener('visibilitychange', () => document.hidden && keepAt());
function goBack() {
  let a = null;
  try {
    a = JSON.parse(mem(AT));
  } catch (e) {}
  if (!a || a.f !== S.file) a = { s: 'film', i: -1, p: 0 };
  /* 有改了还没更新的歌词，就停在开始页让人看见 */
  go(a.s === 'home' && draftOf() ? 'home' : ['lyrics', 'look', 'photo', 'export'].includes(a.s) ? a.s : 'film');
  if (S.lines[a.i]) select(a.i, false);
  cue(clamp(a.p || 0, 0, dur));
  paint();
}
async function boot(d) {
  setOpening(true);
  go('home');
  const back_ = await restore(d);
  setOpening(false);
  if (page === 'home') {
    if (back_ && show.length) {
      goBack();
      say('接着上次的做。');
    } else go('home');
  }
}
window.claude?.hot?.snapshot?.(() => (S.demo ? null : S));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
