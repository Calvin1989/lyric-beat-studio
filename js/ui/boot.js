/* 启动：有上次没做完的就接着做，没有就从第 1 步开始 */
bus.on('opened', () => goStep(S.lines.length ? 2 : 1));
/* 上次停在哪一步、哪一句、放到几秒 */
const AT = 'lyric-at',
  keepAt = () => {
    if (!S.demo && S.file) mem(AT, JSON.stringify({ f: S.file, s: stepNo, i: sel, p: now() }));
  };
addEventListener('pagehide', keepAt);
document.addEventListener('visibilitychange', () => document.hidden && keepAt());
function goBack() {
  let a = null;
  try {
    a = JSON.parse(mem(AT));
  } catch (e) {}
  if (!a || a.f !== S.file) a = { s: 2, i: -1, p: 0 };
  /* 有改了还没更新的歌词，就停在第 1 步让人看见 */
  goStep(a.s === 1 && draftOf() ? 1 : clamp(a.s, 2, 4));
  if (S.lines[a.i]) select(a.i, false);
  cue(clamp(a.p || 0, 0, dur));
  paint();
}
async function boot(d) {
  setOpening(true);
  goStep(1);
  const back_ = await restore(d);
  setOpening(false);
  if (stepNo === 1) {
    if (back_ && show.length) {
      goBack();
      say('接着上次的做。');
    } else goStep(1);
  }
}
window.claude?.hot?.snapshot?.(() => (S.demo ? null : S));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
