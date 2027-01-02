/* 导出的面板：视频、图片、歌词文件三样并排，图片又分整幅画报、挑几句、封面 */
let kind = 'video',
  picKind = 'whole' /* 图片上次看的是哪一种 */,
  made = null /* 做好的 { k 哪一样, L [{ n 文件名, b 文件 }] } */,
  queue = ''; /* 一次导出几个版本时，现在是第几个 */
const KINDS = {
  video: { go: '导出视频', note: '' },
  whole: { go: '保存画报', note: '' },
  some: { go: '保存图片', note: '' },
  cover: { go: '保存封面', note: '拖画面下面的进度条挑一帧，标题在这里改。' },
  sub: { go: '保存成文件', note: '只要歌词和时间。放进剪映、Premiere 用 SRT；传到音乐平台用 LRC。' }
};
/* 一秒成片有多大、要等多久，按上次导出量出来的估。没导过的，大小按定好的清晰度算，要等多久说不准，就不说 */
const RATE_ = 'lyric-out-rate',
  is60 = () => $('fps60').checked,
  qual = () => QUALITY[$('outQ').value || ''],
  rates = () => {
    try {
      return JSON.parse(mem(RATE_)) || {};
    } catch (e) {
      return {};
    }
  },
  rateKey = () => 'video' + S.ratio + (is60() ? '60' : '') + $('outQ').value,
  rateOf = () => {
    const o = rates(),
      q = o['video' + S.ratio],
      f = is60() ? [1.5, 2] : [1, 1];
    /* 这样的没量过，就按标准 30 帧的推：60 帧等两倍时间、文件大一半；清晰度只改大小 */
    return o[rateKey()] || (q && [q[0] * f[0] * qual().v, q[1] * f[1]]);
  },
  learn = (r, sec) =>
    mem(RATE_, JSON.stringify({ ...rates(), [rateKey()]: [r.f.size / sec, r.ms / 1000 / sec] })),
  guess_ = () => {
    const q = rateOf(),
      [a, b] = range();
    return `，大约 ${mb((q ? q[0] : bitsOf(is60() ? 60 : 30, qual()) / 8) * (b - a))} MB` + (q ? `，要等 ${waitText(q[1] * (b - a))}` : '');
  };
const isPic = k => ['whole', 'some', 'cover'].includes(k);
function setKind(k) {
  if (busy || kind === k) return;
  kind = k;
  if (isPic(k)) picKind = k;
  bus.emit('kind', k);
  redoExp();
  $('exp').scrollTop = 0;
}
for (const b of $('eTabs').children) b.onclick = () => setKind(b.dataset.k === 'pic' ? picKind : b.dataset.k);
for (const b of $('picK').children) b.onclick = () => setKind(b.dataset.k);
function expForm() {
  const K = KINDS[kind];
  for (const b of $('eTabs').children) press(b, b.dataset.k === (isPic(kind) ? 'pic' : kind));
  for (const b of $('picK').children) press(b, b.dataset.k === kind);
  for (const e of $('eForm').querySelectorAll('[data-for]')) e.hidden = !e.dataset.for.split(' ').includes(kind);
  const note = kind === 'whole' ? `全部 ${show.length} 句的画面都在这一张图上${S.vary ? '' : '，唱过好几遍的只画一次'}。拼一次要等一会儿。` : K.note;
  $('eNote').textContent = note;
  $('eNote').hidden = !note;
  const small = $('outQ').value === 'small';
  $('eSum').firstElementChild.textContent = SIZES[S.ratio].map(n => Math.round(n * qual().k)).join(' × ') + guess_() + '。';
  $('eLess').textContent = small ? '换回 1080p' : '发微信嫌大？换成 720p';
  $('expGo').textContent = made && made.k === kind ? '再导出一次' : kind === 'some' ? someGo() : K.go;
  $('allGo').hidden = kind !== 'video' || S.outs.length < 2;
  $('allGo').textContent = `${S.outs.length} 个版本一次导出`;
  const ready_ = !!made && made.k === kind;
  $('expSave').hidden = !ready_;
  /* 要人自己点一下才存得进相册，做好以后就把它摆在最显眼的位置 */
  $('expSave').classList.toggle('main', ALBUM);
  $('expGo').classList.toggle('main', !(ALBUM && ready_));
  $('aud').hidden = kind !== 'video' || aud === 'aac';
  /* 导出前看一眼：漏掉的、没把握的先说清楚 */
  const part = useClip && S.clip,
    words = ['video', 'sub'].includes(kind),
    C = words ? checkUp(part) : [],
    lost = kind === 'video' ? [...mediaIds()].filter(id => !MEDIA[id]).length : 0;
  if (words) {
    const M = missNow(part);
    if (M.length) C.unshift({ k: 'miss', m: M[0], t: M.length > 1 ? `${M.length} 处在唱，但没有歌词` : `${missText(M[0])} 在唱，但没有歌词` });
  }
  if (lost) C.push({ k: 'media', t: `${lost} 张照片或视频找不到了` });
  /* 字是逐个亮起来的，字的时间却是估的，要让人知道。只存整句时间的字幕不受影响 */
  if (words && canHear() && estimatedIn(part) && (kind !== 'sub' || SUBS[$('subF').value].word))
    C.push(tuning ? { k: 'wait', t: '正在后台把每个字对准，等它好了再导出更准' } : { k: 'est', t: '字的时间是估算的，可能踩不准' });
  $('expChk').hidden = !C.length;
  $('expChk').replaceChildren(
    ...C.map(c => {
      const d = mk('div'),
        b = mk('button', 'quiet', { cut: '补成整句', est: '按人声对准', miss: '看看补什么' }[c.k] || '去看看');
      b.onclick = () => fixUp(c);
      d.append(mk('span', '', c.t), ...(c.k === 'wait' ? [] : [b]));
      return d;
    })
  );
  $('v-outs').textContent = S.outs.length > 1 ? `${S.outs.length} 个` : '';
  if (S.outs.length > 1) $('outsD').open = true;
  $('v-adv').textContent = [qual().n.split('，').slice(0, 2).join('，'), $('fps60').checked ? '60 帧' : '30 帧'].filter(Boolean).join('，');
  if (kind === 'sub') {
    /* 双语的写法，没有译文就用不上 */
    const tr = S.lines.some(x => x.tr);
    for (const o of $('subF').options) o.hidden = !tr && !!SUBS[o.value].pair;
    if (!tr && SUBS[$('subF').value].pair) $('subF').value = 'lrc';
    $('subOriginF').hidden = !part && !S.seg;
    const first = subLines(part, $('subTr').checked, $('subOrigin').value === 'source')[0];
    $('subSample').textContent = (first ? '首句 ' + exact(first.t) + ' · ' + first.text : '这个范围内没有字幕');
    $('expGo').disabled = !first || busy;
  } else $('expGo').disabled = busy || (kind === 'some' && !someNow().length);
  $('subCopy').disabled = $('expGo').disabled;
  $('subTrF').hidden = !S.lines.some(x => x.tr);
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
        ? '这个浏览器不支持快速导出，会边放边录，歌多长就要等多久。' + (IOS ? '系统升到 iOS 26 以上，或者用电脑做，会快很多。' : '用最新版的 Edge 或 Chrome 会快很多。')
        : '';
  expForm();
}
bus.on('step', p => {
  if (p === 'export') {
    kind = 'video';
    $('subOrigin').value = 'zero';
    redoExp();
    audNote();
  }
  bus.emit('kind', p === 'export' ? kind : '');
});
bus.on('range ratio', redoExp);
bus.on('bad', () => page === 'export' && !busy && expForm());
/* 换帧数、拖片段、撤销，都会让做好的那份和现在的设置对不上 */
bus.on('clip history', () => (made ? redoExp() : page === 'export' && !busy && expForm()));
/* 电脑默认 60 帧，镜头一直在走，30 帧看得出一格一格的；手机慢，默认 30 */
$('fps60').checked = ROOM === 1;
$('fps60').onchange = redoExp;
/* 清晰度跟着人走，不跟着项目走 */
const OUTQ = 'lyric-out-q';
fillSelect('outQ', QUALITY);
$('outQ').value = Object.hasOwn(QUALITY, mem(OUTQ) || '') ? mem(OUTQ) || '' : '';
$('eLess').onclick = () => {
  $('outQ').value = $('outQ').value === 'small' ? '' : 'small';
  $('outQ').dispatchEvent(new Event('change'));
};
$('outQ').onchange = e => {
  mem(OUTQ, e.target.value || null);
  redoExp();
};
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
    openSide('looks');
    return;
  }
  go('edit');
  if (k === 'est') autoAlign();
  else openLine(i, true);
}
/* 把 a 到 b 秒做成视频。返回 { f 文件, ms 用了多久 }，取消或失败返回 null */
async function make(a, b) {
  stop();
  setBusy(true);
  setQuit(false);
  const keep = pos,
    t0 = performance.now(),
    FPS = is60() ? 60 : 30;
  refreshState();
  fullSize(true);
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
  /* 字体、照片、实景都到齐了再开始 */
  try {
    await loadFonts();
    await needWorld();
    const q = qual(),
      O = outCanvas(q),
      c = await vcfg(O.c.width, O.c.height, FPS, q);
    let f;
    if (c)
      try {
        f = await offline(c, O, FPS, on, a, b);
      } catch (e) {
        if (e.quit) throw e;
        console.warn(e);
        slow = true;
        f = await live(O, FPS, on, a, b, q);
      }
    else f = await live(O, FPS, on, a, b, q);
    r = { f, ms: performance.now() - t0 };
    learn(r, b - a);
    $('expMsg').textContent = '';
  } catch (e) {
    $('expMsg').textContent = e && e.quit ? '已取消导出。' : '导出没有成功，请用最新版 Chrome 或 Edge 再试。';
    console.warn(e);
  }
  setBusy(false);
  fullSize(false);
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
  extOf_ = r => (/webm/.test(r.f.type) ? '.webm' : '.mp4');
/* 导出现在这个版本。all 为真时几个版本排着队一个个来，做好一个存一个；取消就停下，前面做好的还在 */
async function exportVideo(all) {
  const back = S.out,
    K = all ? S.outs.map((_, k) => k) : [back],
    L = [];
  let msg = '';
  for (const k of K) {
    useOut(k);
    queue = all ? `第 ${k + 1} 个，共 ${K.length} 个：${outName(outNow())}。` : '';
    const [a, b] = range(),
      r = await make(a, b);
    if (!r) break;
    const item = { b: r.f, n: fileName(outTag() + extOf_(r)) };
    L.push(item);
    /* 大批量下载时只保留最近的成品 */
    if (all) {
      let bytes = r.f.size;
      for (let i = L.length - 2; i >= 0 && L[i].b; i--) {
        bytes += L[i].b.size;
        if (bytes > 128 * 1024 * 1024) L[i].b = null;
      }
    }
    msg = ALBUM ? ALBUM_SAY : saveFile(item.n, item.b);
  }
  queue = '';
  const why = $('expMsg').textContent;
  useOut(back);
  $('expMsg').textContent = why;
  if (!L.length) return;
  made = { k: kind, L: L.filter(q => q.b) };
  expForm();
  if (!ALBUM) $('expSave').textContent = made.L.length < L.length ? '再下载最近 ' + made.L.length + ' 个' : '再下载一次';
  $('expMsg').textContent =
    (L.length < K.length ? `做好了前 ${L.length} 个，后面的停下了。` : all ? `${L.length} 个版本都做好了。` : '视频做好了，') +
    (all ? '' : `${mb(L[0].b.size)} MB。`) +
    (aud === 'aac' ? '声音是 AAC，手机和剪辑软件都能放。' : '') +
    (made.L.length < L.length ? '较早的版本请在下载记录中查看。' : '') +
    msg +
    (all ? '浏览器问要不要下载多个文件时，选允许。' : '');
}
/* 苹果手机上，下载的东西进“文件”，相册里找不到；从分享面板存才进相册。
   要人点了按钮才许打开面板，所以做好以后先等人点 */
const ALBUM = (() => {
    try {
      return IOS && navigator.canShare({ files: [new File(['a'], 'a.jpg', { type: 'image/jpeg' })] });
    } catch (e) {
      return false;
    }
  })(),
  ALBUM_SAY = '点“存到相册”，在弹出来的面板里选“存储”。';
if (ALBUM) $('expSave').textContent = '存到相册';
const subsNow = () =>
  SUBS[$('subF').value].make(
    subLines(useClip && S.clip /* 选了一段，字幕也只要那一段 */, $('subTr').checked, $('subOrigin').value === 'source'),
    ...SIZES[S.ratio]
  );
$('subCopy').onclick = async () => {
  const ok = await copyText(subsNow());
  $('expMsg').textContent = ok ? '复制好了，去要用的地方粘贴。' : '没有复制成功，请点“保存成文件”。';
};
$('expGo').onclick = async () => {
  if (busy) return;
  if (kind === 'sub') $('expMsg').textContent = saveFile(fileName(outTag() + SUBS[$('subF').value].ext), subsNow());
  else if (kind !== 'video') {
    if (kind === 'whole') $('expMsg').textContent = '正在拼，拼好就存……';
    const L = await (kind === 'some' ? saveSome() : saveStill());
    if (!L) return;
    if (L.some(q => !q.b)) $('expMsg').textContent = '没有存成，这张图对浏览器来说太大了，换电脑再试。';
    else if (ALBUM) {
      made = { k: kind, L };
      expForm();
      $('expMsg').textContent = '做好了。' + ALBUM_SAY;
    } else if (L.length > 1 && ROOM === 1) $('expMsg').textContent = saveFile(fileName(` 图片 ${L.length} 张.zip`), await zipUp(L.map(q => ({ path: q.n, blob: q.b })))) + '几张图在一个压缩包里，双击解开。';
    else for (const q of L) $('expMsg').textContent = saveFile(q.n, q.b);
  }
  else exportVideo();
};
$('allGo').onclick = () => busy || exportVideo(true);
$('expSave').onclick = () => {
  if (ALBUM) navigator.share({ files: made.L.map(q => new File([q.b], q.n, { type: q.b.type })) }).catch(e => e.name === 'AbortError' || ($('expMsg').textContent = saveFile(made.L[0].n, made.L[0].b)));
  else for (const q of made.L) $('expMsg').textContent = saveFile(q.n, q.b);
};
$('expX').onclick = () => setQuit(true);
$('subOrigin').onchange = $('subF').onchange = expForm;
fillSelect('subF', SUBS);
