/* 第 4 步：导出 */
let useClip = false,
  made = null,
  clen = 30;
function expForm() {
  press($('rgAll'), !useClip);
  press($('rgClip'), useClip);
  $('clipF').hidden = !useClip;
  for (const b of $('clen').children) press(b, +b.dataset.v === clen);
  $('allLen').textContent = fmt(dur);
  $('clipLen').textContent = S.clip
    ? `${fmt(S.clip.a)} 到 ${fmt(S.clip.b)}，${Math.round(S.clip.b - S.clip.a)} 秒`
    : '自动挑一段';
  /* 导出前看一眼：漏掉的、没把握的先说清楚 */
  const un = S.lines.length - show.length,
    wk = weakLines().length;
  $('expChk').hidden = !un && !wk;
  $('expChk').firstChild.textContent =
    (un ? `有 ${un} 句没有时间，不会出现在视频和字幕里。` : '') + (wk ? `有 ${wk} 句没听清，时间可能不准。` : '');
  $('subTrF').hidden = !S.lines.some(x => x.tr);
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
    useClip = !!S.clip;
    redoExp();
  }
});
/* 换了画幅，之前做好的那份就不对了 */
bus.on('ratio', () => stepNo === 4 && redoExp());
$('expChk').lastChild.onclick = () => {
  const i = S.lines.findIndex(x => x.t == null || x.weak);
  goStep(2);
  if (i >= 0) select(i);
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
/* clear 为真时导出只有字的透明视频 */
async function exportNow(clear) {
  if (busy) return;
  stop();
  setBusy(true);
  setQuit(false);
  const keep = pos,
    FPS = $('fps60').checked && !clear ? 60 : 30,
    [a, b] = useClip && S.clip ? [S.clip.a, S.clip.b] : [0, dur];
  refreshState();
  $('tbox').hidden = $('tbar').hidden = true;
  $('prog').hidden = $('expX').hidden = false;
  $('prog').value = 0;
  $('expGo').hidden = $('expSave').hidden = true;
  $('clrGo').disabled = true;
  cache.clear();
  let slow = false; /* 快速导出中途失败，改成边放边录 */
  const on = (v, left) => {
    $('prog').value = v;
    $('expMsg').textContent =
      `${slow ? '快速导出没有成功，已改成边放边录，歌多长就要等多久。' : ''}正在导出 ${Math.round(v * 100)}%${left ? `，大约还要 ${left > 90 ? Math.ceil(left / 60) + ' 分钟' : Math.ceil(left) + ' 秒'}` : ''}。请让这个窗口开着。`;
  };
  /* 毛笔字的笔顺、字体都到齐了再开始 */
  await loadFonts();
  try {
    const c = !clear && (await vcfg(cv.width, cv.height, FPS));
    let f;
    if (clear) f = await clearVideo(FPS, on, a, b);
    else if (c)
      try {
        f = await offline(c, FPS, on, a, b);
      } catch (e) {
        if (e.quit) throw e;
        console.warn(e);
        slow = true;
        f = await live(FPS, on, a, b);
      }
    else f = await live(FPS, on, a, b);
    made = { b: f, n: fileName((useClip ? ' 片段' : '') + (clear ? ' 透明.mov' : /webm/.test(f.type) ? '.webm' : '.mp4')) };
    $('expSave').hidden = false;
    $('expSave').textContent = hosted ? '保存视频' : '再下载一次';
    const z = `视频做好了，${Math.max(1, Math.round(f.size / 1048576))} MB。${clear ? '拖到剪辑软件里原视频的上面一层就行。' : aud === 'aac' ? '声音是 AAC，手机和剪辑软件都能放。' : ''}`;
    $('expMsg').textContent = z + (hosted ? '点“保存视频”存到电脑。' : await saveFile(made.n, f));
  } catch (e) {
    $('expMsg').textContent = e && e.quit ? '已取消导出。' : '导出没有成功，请用最新版 Chrome 或 Edge 再试。';
    console.warn(e);
  }
  setBusy(false);
  cue(keep);
  $('prog').hidden = $('expX').hidden = true;
  $('expGo').hidden = $('clrGo').disabled = false;
  $('expGo').textContent = made && !clear ? '再导出一次' : '开始导出';
  refreshState();
  paint();
}
$('expGo').onclick = () => exportNow(false);
$('clrGo').onclick = () => exportNow(true);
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
  $('expMsg').textContent = await saveFile(
    fileName((clip ? ' 片段' : '') + ext),
    f.make(subLines(clip, $('subTr').checked), cv.width, cv.height)
  );
};
