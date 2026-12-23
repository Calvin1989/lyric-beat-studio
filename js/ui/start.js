/* 开始页：放歌、贴歌词 */
/* 还没点“开始”的歌词草稿：切到别的步骤、刷新网页都还在。跟着歌走，换了歌就不拿出来 */
const DRAFT = 'lyric-draft';
const draftOf = () => {
    try {
      const d = JSON.parse(mem(DRAFT));
      return d && d.f === S.file ? d.t : '';
    } catch (e) {
      return '';
    }
  },
  keepDraft = () => {
    const t = $('lyr').value;
    if (!S.demo) mem(DRAFT, t.trim() && t.trim() !== lyricText().trim() ? JSON.stringify({ f: S.file, t }) : null);
  };
let opening = false;
const setOpening = v => (opening = v);
function startForm() {
  const has = !!buf && !S.demo;
  $('songName').textContent = has ? S.file : S.file && !S.demo ? S.file : '选择一首歌';
  $('songMeta').textContent = opening
    ? '正在打开上次的歌……'
    : has
      ? fmt(dur) + '，点这里可以换一首'
      : S.file && !S.demo
        ? '浏览器里没有找到这首歌，请重新选一次'
        : '也可以直接拖进来。MP3、FLAC、WAV、M4A 都行';
  $('pickSong').classList.toggle('ok', has);
  const t = $('lyr').value.trim(),
    same = has && S.lines.length && t === lyricText().trim() && !missedLines();
  $('go').disabled = !has || !t;
  $('go').textContent = same ? '继续' : has && S.lines.length ? '更新歌词' : '开始';
  const old = has && S.lines.length;
  $('stT').textContent = old ? '歌曲和歌词' : '做一个歌词视频';
  $('stP').textContent = old
    ? '在这里换歌、改歌词。没改到的句子，时间都不会动。'
    : '放进一首歌和它的歌词，它会自动对好每个字的时间。';
  $('filmF').hidden = !has || !S.film || !!S.lines.length;
  $('go').classList.toggle('ready', has && !!t);
}
bus.on('state', startForm);
bus.on('step', n => {
  if (n === 1) {
    const d = S.demo ? '' : draftOf(),
      m = d ? 0 : missedLines();
    $('lyr').value = S.demo ? '' : d || lyricText();
    $('goNote').textContent =
      d && S.lines.length ? '这是上次改了还没更新的歌词。' : m ? `有 ${m} 行没写时间，以前漏掉了。点“更新歌词”补上。` : '';
    startForm();
  }
});
async function openSong(f, lyr) {
  /* 换歌时清掉上一首的歌词；第一次放歌时，歌还在读就先贴好的歌词要留着 */
  if (buf || S.demo) $('lyr').value = '';
  if (stepNo !== 1) {
    goStep(1);
    $('lyr').value = '';
  }
  const r = await loadSong(f);
  if (!r) return;
  const typed = $('lyr').value.trim() ? $('lyr').value : '';
  $('lyr').value = r.again ? lyricText() : lyr || typed || r.lyrics;
  if (!r.again) S.text = '';
  keepDraft();
  if (r.again) {
    goStep(2);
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
  if (S.lines.length && t.trim() === lyricText().trim() && !missedLines()) {
    goStep(2);
    return;
  }
  const r = loadLyrics(t, $('film').checked);
  if (r === 'none') {
    say('没有读到歌词，请检查一下。', 1);
    return;
  }
  goStep(2);
  if (r === 'kept') say('歌词更新了，每一句的时间都没有动。');
  if (r === 'guess') say('没改的句子都没有动。改过的标了橙色圆点，跟着点一遍就好。');
  if (r === 'timed') {
    const un = S.lines.length - show.length;
    say(`读到 ${S.lines.length} 句，时间用的是歌词里写的${un ? `，其中 ${un} 句没写时间` : ''}。`);
    if (!un) start(0);
  }
  refreshState();
}
async function pick(fs) {
  fs = [...fs];
  await leaveDemo();
  const z = fs.find(f => /\.zip$/i.test(f.name));
  if (z) {
    askOpen(z);
    return;
  }
  const isT = f => /\.(lrc|srt|vtt|txt)$/i.test(f.name),
    t = fs.find(isT),
    a = fs.find(f => !isT(f)),
    x = t ? await readText(t) : '',
    go = () => {
      if (a) openSong(a, x);
      else if (t) {
        if (stepNo !== 1) goStep(1);
        $('lyr').value = x;
        startForm();
        if (buf) begin();
      }
    };
  if (a && buf && S.lines.length) confirmNew('换一首歌？', '换掉', go);
  else go();
}
$('pickSong').onclick = () => $('fSong').click();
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
  goStep(3);
  start(0);
};
/* 退出示例：回到自己的歌，没有就回到空的开始页 */
async function quitDemo() {
  if (busy) return;
  await leaveDemo();
  goStep(1);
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
