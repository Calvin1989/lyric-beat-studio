/* 启动：有上次没做完的就接着做，没有就从第 1 步开始 */
bus.on('opened', () => goStep(S.lines.length ? 2 : 1));
async function boot(d) {
  setOpening(true);
  goStep(1);
  const back_ = await restore(d);
  setOpening(false);
  if (stepNo === 1) {
    if (back_ && show.length) {
      goStep(2);
      say('接着上次的做。');
    } else goStep(1);
  }
}
window.claude?.hot?.snapshot?.(() => (S.demo ? null : S));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
