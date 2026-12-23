/* 先导 5 秒：和正式导出走同一条路，看到的就是成片，顺便估出整份有多大、要等多久 */
let tried = null;
/* 从现在停着的这句开始；选了一段的，从那一段里挑 */
function tryAt() {
  const [a, b] = range(),
    t = now(),
    s = (t > a && t < b && lineAt(t)) || show.find(q => q.t >= a),
    x = clamp(s ? s.t - 0.3 : a, a, Math.max(a, b - 5));
  return [x, Math.min(b, x + 5)];
}
$('tryGo').onclick = async () => {
  if (busy) return;
  const clear = kind === 'clear',
    [a, b] = tryAt(),
    r = await make(clear, a, b);
  if (!r) return;
  tried = r;
  const [x, y] = range(),
    k = (y - x) / (b - a),
    part = useClip ? '这一段' : '整首歌';
  $('tryV').hidden = clear;
  if (!clear) $('tryV').src = URL.createObjectURL(r.f);
  $('tryT').textContent =
    (clear ? '透明视频在网页里放不出来。把这 5 秒存下来，拖进剪辑软件看看能不能用。' : '') +
    `${part}大约 ${mb(r.f.size * k)} MB，在这台电脑上大约要等 ${waitText((r.ms / 1000) * k)}。`;
  $('tryOk').textContent = `就这样，导出${part}`;
  $('dTry').showModal();
  if (!clear)
    $('tryV')
      .play()
      .catch(() => {});
};
$('tryS').onclick = async () => ($('tryT').textContent = await saveFile(fileName(' 5 秒小样' + extOf_(tried)), tried.f));
$('tryOk').onclick = () => {
  $('dTry').close();
  exportVideo(tried.clear);
};
$('dTry').addEventListener('close', () => {
  $('tryV').pause();
  URL.revokeObjectURL($('tryV').src);
  $('tryV').removeAttribute('src');
});
