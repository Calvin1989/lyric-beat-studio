/* 启动：有上次没做完的就接着做，没有就停在开始页 */
bus.on('opened', () => go(S.lines.length && !draftOf() ? 'lyrics' : 'home'));
/* 上次停在哪一页、哪一句、放到几秒 */
const AT = 'lyric-at',
  keepAt = () => {
    if (!S.demo && S.file) mem(AT, JSON.stringify({ f: S.file, s: page, k: subNow(), i: sel, p: now() }));
  };
addEventListener('pagehide', keepAt);
document.addEventListener('visibilitychange', () => document.hidden && keepAt());
function goBack() {
  let a = null;
  try {
    a = JSON.parse(mem(AT));
  } catch (e) {}
  if (!a || a.f !== S.file) a = { s: 'lyrics', i: -1, p: 0 };
  /* 有改了还没更新的歌词，先停在放歌词那一页让人看见 */
  if (['tpl', 'fx', 'bg', 'more'].includes(a.k)) $('look').dataset.sub = a.k;
  if (a.s === 'photo') bgKind = 'photo';
  go(draftOf() ? 'home' : ['look', 'photo', 'export'].includes(a.s) ? a.s : 'lyrics');
  if (S.lines[a.i]) select(a.i, false);
  cue(clamp(a.p || 0, 0, dur));
  paint();
}
async function boot(d) {
  setOpening(true);
  go('home');
  const had = await restore(d);
  setOpening(false);
  if (page === 'home') {
    if (had && show.length) {
      goBack();
      say('接着上次的做。');
    } else go('home');
  }
}
window.claude?.hot?.snapshot?.(() => (S.demo ? null : S));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
