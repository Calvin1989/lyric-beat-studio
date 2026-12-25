/* 开始页：放歌、贴歌词 */
const keepDraft = () => {
  const t = $('lyr').value;
  if (!S.demo) putDraft(t.trim() && t.trim() !== lyricText().trim() ? t : '');
};
/* 开始页上先选好的模板。不选就按歌词推荐 */
let wantTpl = '';
for (const b of $('shots').children)
  b.onclick = () => {
    wantTpl = wantTpl === b.dataset.v ? '' : b.dataset.v;
    for (const q of $('shots').children) press(q, q.dataset.v === wantTpl);
  };
let opening = false;
const setOpening = v => (opening = v);
function startForm() {
  const has = !!buf && !S.demo,
    t = $('lyr').value.trim(),
    old = has && S.lines.length > 0;
  partForm();
  const P = partNow(),
    move = old && !sameCut(part, S.seg),
    words = old && t === lyricText().trim() && !missedLines() && zhAs === S.zhAs,
    same = words && !move;
  $('pickSong').hidden = has;
  $('pickSong').lastChild.textContent = opening
    ? '正在打开上次的歌……'
    : S.file && !S.demo
      ? `没有找到“${S.file}”，请重新选一次`
      : '歌词文件可以一起拖进来';
  $('lyrF').hidden = !has && !t;
  $('songN').textContent = has ? `${S.file}，${fmt(songLen())}` : '还没有选歌';
  $('swap').hidden = !has;
  $('stT').textContent = old ? '歌曲和歌词' : has ? '把歌词贴进来' : '放一首歌，做成歌词视频';
  $('stP').hidden = has;
  $('shotsF').hidden = has || !$('recent').hidden;
  $('go').disabled = !has || !t || typeof P === 'string';
  $('go').textContent = same ? '继续' : move ? (part ? '换成这一段' : '改成整首歌') : old ? '更新歌词' : '开始';
  $('filmF').hidden = !has || !S.film || old;
  $('draftNo').hidden = !(old && !!draftOf());
  /* 读到几句、有没有时间，点之前就让人知道 */
  const L = has && t && !same ? parse(t, zhAs) : [],
    n = L.filter(x => x.t != null).length;
  $('lyrN').textContent = !L.length ? '' : !n ? `读到 ${L.length} 句` : `读到 ${L.length} 句，${n < L.length ? `${n} 句` : ''}自带时间`;
  /* 一句英文一句中文的歌词，中文是译文还是也要唱，让人看一眼 */
  const as = has ? zhAsNow($('lyr').value, zhAs) : '';
  $('zhAsF').hidden = !as;
  for (const b of $('zhAs').children) press(b, b.dataset.v === as);
}
/* 中文行算什么。还没点“开始”，只记在这里 */
let zhAs = '';
for (const b of $('zhAs').children)
  b.onclick = () => {
    zhAs = b.dataset.v;
    startForm();
  };
bus.on('state', startForm);
bus.on('step', p => {
  if (p === 'home') {
    const d = S.demo ? '' : draftOf(),
      m = d ? 0 : missedLines();
    $('lyr').value = S.demo ? '' : d || lyricText();
    zhAs = S.zhAs;
    partOpen();
    $('goNote').textContent =
      d && S.lines.length ? '这是上次改了、还没更新的歌词。' : m ? `有 ${m} 行没写时间，以前漏掉了。点“更新歌词”补上。` : '';
    startForm();
  }
});
async function openSong(d, lyr) {
  /* 换歌时清掉上一首的歌词；第一次放歌时，歌还在读就先贴好的歌词要留着 */
  if (buf || S.demo) $('lyr').value = '';
  if (page !== 'home') {
    go('home');
    $('lyr').value = '';
  }
  const r = await loadSong(d);
  if (!r) return;
  zhAs = S.zhAs;
  partOpen();
  const typed = $('lyr').value.trim() ? $('lyr').value : '';
  $('lyr').value = r.again ? lyricText() : lyr || typed || r.lyrics;
  if (!r.again) S.text = '';
  keepDraft();
  if (r.again) {
    go('lyrics');
    say('接着上次的进度，时间点都还在。');
    return;
  }
  startForm();
  if (lyr) {
    begin();
    return;
  }
  say(r.lyrics && !typed ? '歌曲文件里带了歌词，已经填好。' : $('lyr').value.trim() ? '' : '再把歌词贴进来就可以开始了。', 1);
}
function begin() {
  const t = $('lyr').value;
  if (!buf || !t.trim()) return;
  mem(DRAFT, null);
  if (S.lines.length && sameCut(part, S.seg) && t.trim() === lyricText().trim() && !missedLines() && zhAs === S.zhAs) {
    go('lyrics');
    return;
  }
  putLyrics(t);
}
/* 把一份歌词用到现在这首歌上。在放歌页上还要看选的是整首还是哪一段 */
async function putLyrics(t) {
  const had = S.lines.length > 0,
    P = page === 'home' ? partNow() : { cut: S.seg },
    tpl = had ? '' : wantTpl;
  if (typeof P === 'string') return;
  partStop();
  let r;
  if (sameCut(P.cut, S.seg)) r = loadLyrics(t, $('film').checked, zhAs, tpl, P);
  else {
    say(P.cut ? '正在取出这一段……' : '正在换回整首歌……', 1);
    $('go').disabled = true;
    r = await loadPart(t, $('film').checked, zhAs, tpl, P.cut, P);
    if (!r) return;
    say('');
  }
  if (r === 'out') {
    say('这份歌词的时间，没有一句落在现在做的这一段里。', 1);
    return;
  }
  if (r === 'none') {
    say('没有读到歌词，请检查一下。', 1);
    return;
  }
  /* 要听歌的，趁这会儿选模板；时间已经有了的，直接进工作区 */
  go(['auto', 'tap'].includes(r) ? 'pick' : 'lyrics');
  if (r === 'fit') say(P.cut ? '换好了，歌词的时间已经跟着挪好。' : '改回整首歌了，做好的句子都在原来的位置。');
  if (r === 'grow') say('补上了前后的歌词，做好的句子没有动。');
  if (r === 'all') say(`正在听${P.cut ? '新的这一段' : '整首歌'}，歌词的样子都留着。`);
  if (r === 'kept') say('歌词更新了，每一句的时间都没有动。');
  if (r === 'moved') say(`${movedN} 句换成了歌词里写的新时间，其余的没有动。`);
  if (r === 'guess') say('没改的句子都没有动。改过的标着“没听清”，点“跟唱打点”跟着点一遍就好。');
  if (r === 'timed') {
    const un = S.lines.length - show.length;
    say(`读到 ${S.lines.length} 句，时间用的是歌词里写的${un ? `，其中 ${un} 句没写时间` : ''}。${had ? '想退回原来的歌词，点“撤销”。' : ''}`);
  }
  refreshState();
}
async function pick(fs, vid = tabNow() === 'bg') {
  fs = [...fs];
  const demo = S.demo;
  await leaveDemo();
  const z = fs.find(f => /\.zip$/i.test(f.name));
  if (z) {
    askOpen(z);
    return;
  }
  /* 一次可以拖好几样：照片归照片，歌词归歌词，剩下的才是歌。在“背景”里拖进来的视频是背景，在别处拖进来的问一句 */
  const isT = f => /\.(lrc|srt|vtt|txt)$/i.test(f.name),
    isP = f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|avif|heic)$/i.test(f.name) || (vid && isVideo(f)),
    isA = f => /^(audio|video)\//.test(f.type) || /\.(mp3|flac|wav|m4a|aac|ogg|opus|wma|ape|mp4|mov|webm|m4v|ncm|mgg|mflac|kgm|qmc\w*)$/i.test(f.name),
    t = fs.find(isT),
    P = fs.filter(isP),
    a = fs.find(f => !isT(f) && !isP(f) && isA(f)),
    x = t ? await readText(t) : '';
  if (a && isVideo(a) && ready() && onEdit() && !demo && vid !== null) {
    dropped = fs;
    $('dropN').textContent = a.name;
    $('dDrop').showModal();
    return;
  }
  if (a) {
    const d = await readSong(a);
    if (!d) return;
    if (buf && (S.lines.length || draftOf())) confirmNew('换一首歌？', '换掉', () => openSong(d, x));
    else openSong(d, x);
  } else if (t) {
    if (buf && S.lines.length && !demo) {
      zhAs = S.zhAs;
      putLyrics(x);
    } else {
      go('home');
      $('lyr').value = x;
      startForm();
      keepDraft();
      if (buf && !S.lines.length) begin();
    }
  } else if (P.length) {
    if (ready() && !demo) {
      bgKind = 'photo';
      openTab('bg');
      spreadMedia(P);
    } else say('照片先留着，等歌词对好时间，再拖进来。', 1);
  } else say(`“${fs[0].name}”用不上。这里可以放歌曲、视频、照片，还有 LRC、SRT、TXT 歌词。`, 1);
}
/* 做到一半拖进来一段视频：是新的歌，还是当背景 */
let dropped = [];
for (const [id, v] of [
  ['dropSong', null],
  ['dropBg', true]
])
  $(id).onclick = () => {
    $('dDrop').close();
    pick(dropped, v);
  };
$('draftNo').onclick = () => {
  putDraft('');
  go('lyrics');
};
$('pickSong').onclick = $('swap').onclick = () => $('fSong').click();
$('impLyr').onclick = () => $('fLyr').click();
$('go').onclick = begin;
$('lyr').oninput = () => {
  $('goNote').textContent = '';
  startForm();
  keepDraft();
};
$('demoBtn').onclick = async () => {
  keepDraft();
  $('demoBtn').disabled = true;
  const ok = await openDemo().catch(() => false);
  $('demoBtn').disabled = false;
  if (!ok) return;
  go('lyrics');
  start(0);
};
/* 退出示例：回到自己的歌，没有就回到空的开始页 */
async function quitDemo() {
  if (busy) return;
  await leaveDemo();
  go('home');
}
$('demoX').onclick = quitDemo;
bus.on('leave', quitDemo);
bus.on('state', () => ($('demoX').hidden = !S.demo));
$('fSong').onchange = $('fLyr').onchange = e => {
  const f = [...e.target.files];
  e.target.value = '';
  if (f.length) pick(f);
};
addEventListener('dragover', e => {
  e.preventDefault();
  document.body.classList.add('drop');
});
addEventListener('dragleave', e => {
  if (!e.relatedTarget) document.body.classList.remove('drop');
});
addEventListener('drop', e => {
  e.preventDefault();
  document.body.classList.remove('drop');
  if (e.dataTransfer.files.length && !busy) pick(e.dataTransfer.files);
});
