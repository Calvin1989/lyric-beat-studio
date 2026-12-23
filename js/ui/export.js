/* 第 4 步：导出 */
let useClip = false,
  made = null,
  ratio4 = 'h',
  clen = 30;
function expForm() {
  for (const b of $('eRatio').children) press(b, b.dataset.v === ratio4);
  press($('rgAll'), !useClip);
  press($('rgClip'), useClip);
  $('clipF').hidden = !useClip;
  for (const b of $('clen').children) press(b, +b.dataset.v === clen);
  $('allLen').textContent = fmt(dur);
  $('clipLen').textContent = S.clip
    ? `${fmt(S.clip.a)} 到 ${fmt(S.clip.b)}，${Math.round(S.clip.b - S.clip.a)} 秒`
    : '自动挑一段';
  const un = S.lines.length - show.length;
  if (un && !$('expMsg').textContent) $('expMsg').textContent = `还有 ${un} 句没有时间，不会出现在视频里。`;
  paint();
}
const redoExp = () => {
  if (busy) return;
  made = null;
  $('expSave').hidden = true;
  $('expGo').hidden = false;
  $('expGo').textContent = '开始导出';
  $('expMsg').textContent = '';
  expForm();
};
const sizeTo = v => {
  sizeCanvas(v);
  cache.clear();
  bus.emit('ratio');
};
/* 横竖屏在这一步才需要选，选了预览马上变 */
/* 声音格式先查清楚：AAC 到处能放；浏览器不会编 AAC 时只能用 Opus，要提前说 */
let aud = null;
async function audNote() {
  const c = await vcfg(1920, 1080, 30).catch(() => null);
  aud = c ? c.a.m : 'live';
  $('aud').hidden = aud === 'aac';
  $('aud').textContent =
    aud === 'opus'
      ? '这个浏览器只能导出 Opus 格式的声音，部分手机和剪辑软件放不出来。换最新版的 Edge 或 Chrome 打开再导出，一般就能用通用的 AAC。'
      : aud === 'live'
        ? '这个浏览器不支持快速导出，会边放边录，歌多长就要等多久。用最新版的 Edge 或 Chrome 会快很多。'
        : '';
}
bus.on('clip', expForm);
bus.on('step', n => {
  if (n === 4) {
    audNote();
    ratio4 = S.ratio;
    useClip = !!S.clip;
    redoExp();
  }
});
for (const b of $('eRatio').children)
  b.onclick = () => {
    if (busy) return;
    if (ratio4 !== b.dataset.v) melt();
    ratio4 = S.ratio = b.dataset.v;
    sizeTo(ratio4);
    paint();
    commit();
    redoExp();
  };
const setClip = () => {
  S.clip = pickClip(clen);
  commit();
};
$('rgAll').onclick = () => {
  if (busy) return;
  useClip = false;
  S.clip = null;
  commit();
  redoExp();
};
$('rgClip').onclick = () => {
  if (busy) return;
  useClip = true;
  if (!S.clip) setClip();
  if (S.clip) seek(S.clip.a + 1.5);
  redoExp();
};
for (const b of $('clen').children)
  b.onclick = () => {
    stop();
    clen = +b.dataset.v;
    setClip();
    if (S.clip) seek(S.clip.a + 1.5);
    redoExp();
  };
$('cHear').onclick = () => (playing ? stop() : S.clip && start(S.clip.a, S.clip.b, S.clip.a));
$('expGo').onclick = async () => {
  if (busy) return;
  stop();
  setBusy(true);
  setQuit(false);
  const keep = pos,
    FPS = $('fps60').checked ? 60 : 30,
    [a, b] = useClip && S.clip ? [S.clip.a, S.clip.b] : [0, dur];
  refreshState();
  $('tbox').hidden = $('tbar').hidden = true;
  $('prog').hidden = $('expX').hidden = false;
  $('prog').value = 0;
  $('expGo').hidden = true;
  sizeTo(ratio4);
  let slow = false; /* 快速导出中途失败，改成边放边录 */
  const on = (v, left) => {
    $('prog').value = v;
    $('expMsg').textContent =
      `${slow ? '快速导出没有成功，已改成边放边录，歌多长就要等多久。' : ''}正在导出 ${Math.round(v * 100)}%${left ? `，大约还要 ${left > 90 ? Math.ceil(left / 60) + ' 分钟' : Math.ceil(left) + ' 秒'}` : ''}。请让这个窗口开着。`;
  };
  /* 毛笔字的笔顺、字体都到齐了再开始 */
  await loadFonts();
  try {
    const c = await vcfg(cv.width, cv.height, FPS);
    let f;
    if (c)
      try {
        f = await offline(c, FPS, on, a, b);
      } catch (e) {
        if (e.quit) throw e;
        console.warn(e);
        slow = true;
        f = await live(FPS, on, a, b);
      }
    else f = await live(FPS, on, a, b);
    made = { b: f, n: fileName((useClip ? ' 片段' : '') + (/webm/.test(f.type) ? '.webm' : '.mp4')) };
    $('expSave').hidden = false;
    const z = `视频做好了，${Math.max(1, Math.round(f.size / 1048576))} MB。${aud === 'aac' ? '声音是 AAC，手机和剪辑软件都能放。' : ''}`;
    $('expMsg').textContent = z + (hosted ? '点“保存视频”存到电脑。' : await saveFile(made.n, f));
  } catch (e) {
    $('expMsg').textContent = e && e.quit ? '已取消导出。' : '导出没有成功，请用最新版 Chrome 或 Edge 再试。';
    console.warn(e);
  }
  setBusy(false);
  cue(keep);
  $('prog').hidden = $('expX').hidden = true;
  $('expGo').hidden = false;
  $('expGo').textContent = made ? '再导出一次' : '开始导出';
  refreshState();
  paint();
};
$('expSave').onclick = async () => {
  $('expMsg').textContent = await saveFile(made.n, made.b);
};
$('expX').onclick = () => setQuit(true);
$('subF').innerHTML = Object.entries(SUBS)
  .map(([k, f]) => `<option value="${k}">${f.n}</option>`)
  .join('');
$('subGo').onclick = async () => {
  const f = SUBS[$('subF').value],
    clip = useClip && S.clip /* 选了“只要高潮”，字幕也只要那一段 */,
    ext = hosted ? f.ext.replace('.', '_').toUpperCase() + '.txt' : f.ext;
  $('expMsg').textContent = await saveFile(fileName((clip ? ' 片段' : '') + ext), f.make(subLines(clip), cv.width, cv.height));
};
