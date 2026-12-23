/* 导出页：视频、字幕、透明视频、封面，四样分开，同一个大按钮 */
let kind = 'video',
  made = null;
const KINDS = {
  video: { go: '导出视频', note: '带声音的成片，直接能发。', try: 1 },
  sub: { go: '保存字幕文件', note: '只要歌词和时间，放进剪映、Premiere 里用。' },
  clear: {
    go: '导出透明视频',
    note: '只有字，背景透明，没有声音。拖到剪辑软件里原视频的上面一层。文件比较大，一分钟大约几百 MB。',
    try: 1
  },
  cover: { go: '保存封面', note: '拖预览下面的进度条挑一帧，标题在这里改。' }
};
function expForm() {
  const K = KINDS[kind];
  for (const b of $('etabs').children) b.setAttribute('aria-selected', b.dataset.k === kind);
  for (const e of $('eForm').querySelectorAll('[data-for]')) e.hidden = !e.dataset.for.split(' ').includes(kind);
  $('eNote').textContent = K.note;
  $('expGo').textContent = made && made.k === kind ? '再导出一次' : K.go;
  $('tryGo').hidden = !K.try;
  $('expSave').hidden = !made || made.k !== kind;
  $('aud').hidden = kind !== 'video' || aud === 'aac';
  /* 导出前看一眼：漏掉的、没把握的先说清楚 */
  const un = S.lines.length - show.length,
    wk = weakLines().length;
  $('expChk').hidden = kind === 'cover' || (!un && !wk);
  $('expChk').firstChild.textContent =
    (un ? `有 ${un} 句没有时间，不会出现在视频和字幕里。` : '') + (wk ? `有 ${wk} 句没听清，时间可能不准。` : '');
  $('subTrF').hidden = !S.lines.some(x => x.tr);
}
/* 换了范围、画幅、导出哪一样，之前那份和提示就不对了 */
const redoExp = () => {
  if (busy || stepNo !== 4) return;
  made = null;
  $('expMsg').textContent = '';
  expForm();
  paint();
};
for (const b of $('etabs').children)
  b.onclick = () => {
    if (kind === b.dataset.k) return;
    kind = b.dataset.k;
    bus.emit('kind', kind);
    redoExp();
  };
/* 声音格式先查清楚：AAC 到处能放；浏览器不会编 AAC 时只能用 Opus，要提前说 */
let aud = 'aac';
async function audNote() {
  const c = await vcfg(1920, 1080, 30).catch(() => null);
  aud = c ? c.a.m : 'live';
  $('aud').textContent =
    aud === 'opus'
      ? '这个浏览器只能导出 Opus 格式的声音，部分手机和剪辑软件放不出来。换最新版的 Edge 或 Chrome 打开再导出，一般就能用通用的 AAC。'
      : aud === 'live'
        ? '这个浏览器不支持快速导出，会边放边录，歌多长就要等多久。用最新版的 Edge 或 Chrome 会快很多。'
        : '';
  expForm();
}
bus.on('step', n => {
  if (n === 4) {
    redoExp();
    audNote();
  }
  bus.emit('kind', n === 4 ? kind : '');
});
bus.on('range ratio', redoExp);
bus.on('clip', () => made && redoExp());
$('expChk').lastChild.onclick = () => {
  const i = S.lines.findIndex(x => x.t == null || x.weak);
  goStep(2);
  if (i >= 0) select(i);
};
/* 把 a 到 b 秒做成视频。clear 为真时只有字、背景透明。返回 { f 文件, ms 用了多久, clear }，取消或失败返回 null */
async function make(clear, a, b) {
  stop();
  setBusy(true);
  setQuit(false);
  const keep = pos,
    t0 = performance.now(),
    FPS = $('fps60').checked && !clear ? 60 : 30;
  refreshState();
  $('tbox').hidden = $('tbar').hidden = true;
  $('prog').hidden = $('expX').hidden = false;
  $('prog').value = 0;
  $('expSave').hidden = true;
  cache.clear();
  let slow = false /* 快速导出中途失败，改成边放边录 */,
    r = null;
  const on = (v, left) => {
    $('prog').value = v;
    $('expMsg').textContent =
      `${slow ? '快速导出没有成功，已改成边放边录，歌多长就要等多久。' : ''}正在导出 ${Math.round(v * 100)}%${left ? `，大约还要 ${waitText(left)}` : ''}。请让这个窗口开着。`;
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
    r = { f, clear, ms: performance.now() - t0 };
    $('expMsg').textContent = '';
  } catch (e) {
    $('expMsg').textContent = e && e.quit ? '已取消导出。' : '导出没有成功，请用最新版 Chrome 或 Edge 再试。';
    console.warn(e);
  }
  setBusy(false);
  cue(keep);
  $('prog').hidden = $('expX').hidden = true;
  refreshState();
  paint();
  return r;
}
const waitText = s => (s > 90 ? Math.ceil(s / 60) + ' 分钟' : Math.ceil(s) + ' 秒'),
  mb = n => Math.max(1, Math.round(n / 1048576)),
  extOf_ = r => (r.clear ? ' 透明.mov' : /webm/.test(r.f.type) ? '.webm' : '.mp4');
async function exportVideo(clear) {
  const [a, b] = range(),
    r = await make(clear, a, b);
  if (!r) return;
  made = { k: kind, b: r.f, n: fileName((useClip ? ' 片段' : '') + extOf_(r)) };
  expForm();
  $('expSave').textContent = hosted ? '保存视频' : '再下载一次';
  const z = `视频做好了，${mb(r.f.size)} MB。${!clear && aud === 'aac' ? '声音是 AAC，手机和剪辑软件都能放。' : ''}`;
  $('expMsg').textContent = z + (hosted ? '点“保存视频”存到电脑。' : await saveFile(made.n, r.f));
}
async function exportSubs() {
  const f = SUBS[$('subF').value],
    clip = useClip && S.clip /* 选了一段，字幕也只要那一段 */,
    ext = hosted ? f.ext.replace('.', '_').toUpperCase() + '.txt' : f.ext;
  $('expMsg').textContent = await saveFile(
    fileName((clip ? ' 片段' : '') + ext),
    f.make(subLines(clip, $('subTr').checked), cv.width, cv.height)
  );
}
$('expGo').onclick = async () => {
  if (busy) return;
  if (kind === 'sub') exportSubs();
  else if (kind === 'cover') $('expMsg').textContent = await saveCover();
  else exportVideo(kind === 'clear');
};
$('expSave').onclick = async () => {
  $('expMsg').textContent = await saveFile(made.n, made.b);
};
$('expX').onclick = () => setQuit(true);
$('subF').innerHTML = Object.entries(SUBS)
  .map(([k, f]) => `<option value="${k}">${f.n}</option>`)
  .join('');
