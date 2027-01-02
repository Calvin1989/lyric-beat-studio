/* “歌曲”这一栏：换歌、片头片尾的字 */
/* 片头、片尾：改的时候画面停到看得见的地方 */
for (const [id, at] of [
  ['ttl', () => 0],
  ['sub', () => 0],
  ['endt', () => (lastOf(GAPS)?.kind === 'out' ? Math.min(dur - 1.1, lastOf(GAPS).a + 5) : now())]
]) {
  $(id).onfocus = () => !playing && seek(Math.max(0, at()));
  $(id).oninput = e => {
    S[id] = e.target.value;
    cache.clear();
    paint();
  };
  $(id).onchange = () => {
    bus.emit('words');
    after();
  };
}
function trackForm() {
  if (!sideOn('track') || !buf) return;
  $('trkN').textContent = S.ttl || nameOf(S);
  $('trkT').textContent = [S.sub, S.seg ? `只做 ${fmt(S.seg.a)}–${fmt(S.seg.b)}` : fmt(dur)].filter(Boolean).join('，');
  for (const k of ['ttl', 'sub', 'endt']) if (document.activeElement !== $(k)) $(k).value = S[k];
}
bus.on('step side edited', trackForm);
