/* 导出的面板：一个大按钮导出视频；封面、字幕、透明视频各在里面一层 */
let kind = 'video',
  made = null /* 做好的 { k 哪一样, L [{ n 文件名, b 文件 }] } */,
  queue = ''; /* 一次导出几个版本时，现在是第几个 */
const KINDS = {
  video: { t: '导出视频', go: '导出视频', note: '', try: 1 },
  cover: { t: '封面图', go: '保存封面', note: '拖画面下面的进度条挑一帧，标题在这里改。', use: 'JPG' },
  sub: { t: '歌词、字幕文件', go: '保存成文件', note: '只要歌词和时间。放进剪映、Premiere 用 SRT；传到音乐平台用 LRC。', use: 'LRC、SRT、TTML……' },
  clear: {
    t: '透明背景的字',
    go: '导出透明视频',
    note: '只有字，背景透明，没有声音。拖到剪辑软件里原视频的上面一层。文件比较大，一分钟大约几百 MB。',
    use: '放进剪辑软件',
    try: 1
  }
};
/* 上次导出量出来的：一秒成片有多大、要等多久。有了才估，不瞎猜 */
const RATE_ = 'lyric-out-rate',
  is60 = k => k === 'video' && $('fps60').checked,
  qualOf = k => QUALITY[(k === 'video' && $('outQ').value) || ''],
  rates = () => {
    try {
      return JSON.parse(mem(RATE_)) || {};
    } catch (e) {
      return {};
    }
  },
  rateKey = k => k + S.ratio + (is60(k) ? '60' : '') + (k === 'video' ? $('outQ').value : ''),
  rateOf = k => {
    const o = rates(),
      q = o[k + S.ratio],
      f = is60(k) ? [1.5, 2] : [1, 1];
    /* 这样的没量过，就按标准 30 帧的推：60 帧等两倍时间、文件大一半；清晰度只改大小 */
    return o[rateKey(k)] || (q && [q[0] * f[0] * qualOf(k).v, q[1] * f[1]]);
  },
  learn = (r, sec) =>
    mem(RATE_, JSON.stringify({ ...rates(), [rateKey(r.clear ? 'clear' : 'video')]: [r.f.size / sec, r.ms / 1000 / sec] })),
  guess_ = k => {
    const q = rateOf(k),
      [a, b] = range();
    return q ? `，大约 ${mb(q[0] * (b - a))} MB，要等 ${waitText(q[1] * (b - a))}` : '';
  };
function setKind(k) {
  if (busy || kind === k) return;
  kind = k;
  bus.emit('kind', k);
  redoExp();
  $('exp').scrollTop = 0;
  enter($('eForm'), { x: k === 'video' ? -18 : 18, ms: 240 });
}
for (const k in KINDS)
  if (KINDS[k].use) {
    const b = mk('button', 'lrow');
    b.dataset.k = k;
    b.append(mk('span', '', KINDS[k].t), mk('small', '', KINDS[k].use));
    b.onclick = () => setKind(k);
    $('eMore').append(b);
  }
$('expB').onclick = () => setKind('video');
const FADES = [
    ['fadeA', 'fadeAv', 'a'],
    ['fadeZ', 'fadeZv', 'z']
  ],
  fadeSay = (id, v) => ($(id).textContent = v ? `${+v.toFixed(2)} 秒` : '不要');
function expForm() {
  const K = KINDS[kind];
  $('expT').textContent = K.t;
  $('expB').hidden = kind === 'video';
  for (const e of $('eForm').querySelectorAll('[data-for]')) e.hidden = !e.dataset.for.split(' ').includes(kind);
  $('eNote').textContent = K.note;
  $('eNote').hidden = !K.note;
  $('eSum').textContent = SIZES[S.ratio].map(n => Math.round(n * qualOf(kind).k)).join(' × ') + guess_(kind);
  /* 只导出一段才有淡入淡出 */
  $('fadeF').hidden = kind !== 'video' || !isPart(...range());
  for (const [id, b, k] of FADES) {
    $(id).value = S.fade[k];
    fadeSay(b, S.fade[k]);
  }
  $('expGo').textContent = made && made.k === kind ? '再导出一次' : K.go;
  $('tryGo').hidden = !K.try;
  $('allGo').hidden = !K.try || S.outs.length < 2;
  $('allGo').textContent = `${S.outs.length} 个版本一次导出`;
  $('expSave').hidden = !made || made.k !== kind;
  $('aud').hidden = kind !== 'video' || aud === 'aac';
  /* 导出前看一眼：漏掉的、没把握的先说清楚 */
  const part = useClip && S.clip,
    C = kind === 'cover' ? [] : checkUp(part),
    lost = kind === 'video' ? [...mediaIds()].filter(id => !MEDIA[id]).length : 0;
  if (kind !== 'cover') {
    const M = missNow(part);
    if (M.length) C.unshift({ k: 'miss', m: M[0], t: M.length > 1 ? `${M.length} 处在唱，但没有歌词` : `${missText(M[0])} 在唱，但没有歌词` });
  }
  if (lost) C.push({ k: 'media', t: `${lost} 张照片或视频找不到了` });
  /* 字是逐个亮起来的，字的时间却是估的，要让人知道。只存整句时间的字幕不受影响 */
  if (kind !== 'cover' && canHear() && estimatedIn(part) && (kind !== 'sub' || SUBS[$('subF').value].word))
    C.push({ k: 'est', t: '字的时间是估算的，可能踩不准' });
  const cut = show.filter(s => (!part || (s.end > part.a && s.t < part.b)) && ['safe', 'wide'].some(k => badOf(s.i).includes(k)));
  if (kind !== 'sub' && cut.length) C.push({ k: 'fit', i: cut[0].i, t: `${cut.length} 句被按钮挡住或超出画面` });
  $('expChk').hidden = !C.length;
  $('expChk').replaceChildren(
    ...C.map(c => {
      const d = mk('div'),
        b = mk('button', 'quiet', { cut: '补成整句', est: '按人声对准', fit: '自动挪开', miss: '看看补什么' }[c.k] || '去看看');
      b.onclick = () => fixUp(c);
      d.append(mk('span', '', c.t), b);
      return d;
    })
  );
  $('v-adv').textContent = [qualOf('video').n.split('，').slice(0, 2).join('，'), $('bundle').checked && '打包', $('fps60').checked && '60 帧'].filter(Boolean).join('，');
  if (kind === 'sub') {
    /* 双语的写法，没有译文就用不上 */
    const tr = S.lines.some(x => x.tr);
    for (const o of $('subF').options) o.hidden = !tr && !!SUBS[o.value].pair;
    if (!tr && SUBS[$('subF').value].pair) $('subF').value = 'lrc';
    $('subOriginF').hidden = !part && !S.seg;
    const first = subLines(part, $('subTr').checked, $('subOrigin').value === 'source')[0];
    $('subSample').textContent = (first ? '首句 ' + exact(first.t) + ' · ' + first.text : '这个范围内没有字幕') +
      (SUBS[$('subF').value].noTr && S.lines.some(x => x.tr) ? '。该格式不含译文。' : '');
    $('expGo').disabled = !first || busy;
  } else $('expGo').disabled = busy;
  $('subCopy').disabled = $('expGo').disabled;
  $('subTrF').hidden = !S.lines.some(x => x.tr) || SUBS[$('subF').value].noTr;
}
/* 换了范围、画幅、导出哪一样，之前那份和提示就不对了 */
const redoExp = () => {
  if (busy || page !== 'export') return;
  made = null;
  $('expMsg').textContent = '';
  expForm();
  paint();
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
bus.on('step', p => {
  if (p === 'export') {
    kind = 'video';
    $('subOrigin').value = 'zero';
    $('bundle').checked = false;
    redoExp();
    audNote();
  }
  bus.emit('kind', p === 'export' ? kind : '');
});
bus.on('range ratio', redoExp);
bus.on('bad', () => page === 'export' && !busy && expForm());
/* 换帧数、拖片段、撤销，都会让做好的那份和现在的设置对不上 */
bus.on('clip history', () => (made ? redoExp() : page === 'export' && !busy && expForm()));
$('fps60').onchange = redoExp;
/* 清晰度跟着人走，不跟着项目走 */
const OUTQ = 'lyric-out-q';
fillSelect('outQ', QUALITY);
$('outQ').value = Object.hasOwn(QUALITY, mem(OUTQ) || '') ? mem(OUTQ) || '' : '';
$('outQ').onchange = e => {
  mem(OUTQ, e.target.value || null);
  redoExp();
};
/* 声音淡入、淡出多久 */
for (const [id, b, k] of FADES) {
  $(id).oninput = e => fadeSay(b, +e.target.value);
  $(id).onchange = e => {
    S.fade = { ...S.fade, [k]: +e.target.value };
    commit();
    redoExp();
  };
}
function fixUp({ k, i, m }) {
  if (k === 'miss') {
    go('edit');
    openMiss(m);
    return;
  }
  if (k === 'cut') {
    const L = show.filter(s => s.end > S.clip.a + 0.1 && s.t < S.clip.b - 0.1);
    setRange(clipOf(show.indexOf(L[0]), show.indexOf(lastOf(L))));
    return;
  }
  if (k === 'media') {
    openSide('photo');
    return;
  }
  if (k === 'fit') {
    dodgeAll();
    expForm();
    return;
  }
  showLine();
  if (k === 'est') autoAlign();
  else select(i);
}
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
      `${queue}${slow ? '快速导出没有成功，已改成边放边录，歌多长就要等多久。' : ''}正在导出 ${Math.round(v * 100)}%${left ? `，大约还要 ${waitText(left)}` : ''}。请让这个窗口开着。`;
  };
  /* 毛笔字的笔顺、字体都到齐了再开始 */
  try {
    await loadFonts();
    const q = qualOf('video'),
      O = outCanvas(clear ? QUALITY[''] : q),
      c = !clear && (await vcfg(O.c.width, O.c.height, FPS, q));
    let f;
    if (clear) f = await clearVideo(FPS, on, a, b);
    else if (c)
      try {
        f = await offline(c, O, FPS, on, a, b);
      } catch (e) {
        if (e.quit) throw e;
        console.warn(e);
        slow = true;
        f = await live(O, FPS, on, a, b, q);
      }
    else f = await live(O, FPS, on, a, b, q);
    r = { f, clear, ms: performance.now() - t0 };
    learn(r, b - a);
    $('expMsg').textContent = '';
  } catch (e) {
    $('expMsg').textContent = e && e.quit ? '已取消导出。' : '导出没有成功，请用最新版 Chrome 或 Edge 再试。';
    console.warn(e);
  }
  setBusy(false);
  cue(keep);
  $('prog').hidden = $('expX').hidden = true;
  refreshState();
  const msg = $('expMsg').textContent;
  expForm(); /* 这回量出了大小和时间，写上去 */
  $('expMsg').textContent = msg;
  paint();
  return r;
}
const waitText = s => (s > 90 ? Math.ceil(s / 60) + ' 分钟' : Math.ceil(s) + ' 秒'),
  mb = n => Math.max(1, Math.round(n / 1048576)),
  extOf_ = r => (r.clear ? ' 透明.mov' : /webm/.test(r.f.type) ? '.webm' : '.mp4');
/* 导出现在这个版本。all 为真时几个版本排着队一个个来，做好一个存一个；取消就停下，前面做好的还在 */
async function exportVideo(clear, all) {
  const back = S.out,
    K = all ? S.outs.map((_, k) => k) : [back],
    L = [];
  let msg = '', packageFailed = false;
  for (const k of K) {
    useOut(k);
    queue = all ? `第 ${k + 1} 个，共 ${K.length} 个：${outName(outNow())}。` : '';
    const [a, b] = range(),
      r = await make(clear, a, b);
    if (!r) break;
    let item = { b: r.f, n: fileName(outTag() + extOf_(r)) };
    if (!clear && $('bundle').checked) {
      setBusy(true);
      refreshState();
      try {
        $('expMsg').textContent = '正在打包视频、封面和字幕……';
        const sub = SUBS.srt.make(subLines(useClip && S.clip));
        if (r.f.size >= 0xff000000) throw Error('视频超过普通 ZIP 容量');
        const poster = await posterAt(a,b);
        const zip = await zipUp([
          { path: 'video' + extOf_(r), blob: r.f },
          { path: 'cover.jpg', blob: poster },
          { path: 'lyrics.srt', blob: new Blob([sub]) }
        ]);
        item = { b: zip, n: fileName(outTag() + ' 发布包.zip') };
      } catch (e) {
        console.warn(e);
        packageFailed = true;
      } finally {
        setBusy(false);
        refreshState();
      }
    }
    L.push(item);
    /* 大批量下载时只保留最近的成品。托管环境要等手动保存，不能提前释放。 */
    if (!hosted && all) {
      let bytes = r.f.size;
      for (let i = L.length - 2; i >= 0 && L[i].b; i--) {
        bytes += L[i].b.size;
        if (bytes > 128 * 1024 * 1024) L[i].b = null;
      }
    }
    if (!hosted) msg = await saveFile(item.n, item.b);
  }
  queue = '';
  const why = $('expMsg').textContent;
  useOut(back);
  $('expMsg').textContent = why;
  if (!L.length) return;
  made = { k: kind, L: L.filter(q => q.b) };
  expForm();
  $('expSave').textContent = hosted ? '保存视频' : made.L.length < L.length ? '再下载最近 ' + made.L.length + ' 个' : '再下载一次';
  $('expMsg').textContent =
    (L.length < K.length ? `做好了前 ${L.length} 个，后面的停下了。` : all ? `${L.length} 个版本都做好了。` : '视频做好了，') +
    (all ? '' : `${mb(L[0].b.size)} MB。`) +
    (!clear && aud === 'aac' ? '声音是 AAC，手机和剪辑软件都能放。' : '') +
    (packageFailed ? '部分打包失败，已保留对应视频。' : '') +
    (made.L.length < L.length ? '较早的版本请在下载记录中查看。' : '') +
    (hosted ? '点“保存视频”存到电脑。' : msg + (all ? '浏览器问要不要下载多个文件时，选允许。' : ''));
}
const subsNow = () =>
  SUBS[$('subF').value].make(
    subLines(useClip && S.clip /* 选了一段，字幕也只要那一段 */, $('subTr').checked, $('subOrigin').value === 'source'),
    cv.width,
    cv.height
  );
$('subCopy').onclick = async () => {
  const ok = await copyText(subsNow());
  $('expMsg').textContent = ok ? '复制好了，去要用的地方粘贴。' : '没有复制成功，请点“保存成文件”。';
};
async function exportSubs() {
  const f = SUBS[$('subF').value],
    ext = hosted ? f.ext.replace('.', '_').toUpperCase() + '.txt' : f.ext;
  $('expMsg').textContent = await saveFile(fileName(outTag() + ext), subsNow());
}
$('expGo').onclick = async () => {
  if (busy) return;
  if (kind === 'sub') exportSubs();
  else if (kind === 'cover') $('expMsg').textContent = await saveCover();
  else exportVideo(kind === 'clear');
};
$('allGo').onclick = () => busy || exportVideo(kind === 'clear', true);
$('expSave').onclick = async () => {
  for (const q of made.L) $('expMsg').textContent = await saveFile(q.n, q.b);
};
$('expX').onclick = () => setQuit(true);
$('subOrigin').onchange = $('subF').onchange = expForm;
$('bundle').onchange = redoExp;
fillSelect('subF', SUBS);
