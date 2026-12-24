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
  const has = !!buf && !S.demo,
    t = $('lyr').value.trim(),
    old = has && S.lines.length > 0,
    same = old && t === lyricText().trim() && !missedLines();
  $('pickSong').hidden = has;
  $('pickSong').lastChild.textContent = opening
    ? '正在打开上次的歌……'
    : S.file && !S.demo
      ? `没有找到“${S.file}”，请重新选一次`
      : '或者直接拖进来';
  $('lyrF').hidden = !has && !t;
  $('songN').textContent = has ? `${S.file}，${fmt(dur)}` : '还没有选歌';
  $('swap').hidden = !has;
  $('stT').textContent = old ? '歌曲和歌词' : has ? '把歌词贴进来' : '放一首歌，做成歌词视频';
  $('stP').hidden = has;
  $('shots').hidden = has || !$('recent').hidden;
  $('go').disabled = !has || !t;
  $('go').textContent = same ? '继续' : old ? '更新歌词' : '开始';
  $('filmF').hidden = !has || !S.film || old;
}
bus.on('state', startForm);
bus.on('step', p => {
  if (p === 'home') {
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
  if (page !== 'home') {
    go('home');
    $('lyr').value = '';
  }
  const r = await loadSong(f);
  if (!r) return;
  const typed = $('lyr').value.trim() ? $('lyr').value : '';
  $('lyr').value = r.again ? lyricText() : lyr || typed || r.lyrics;
  if (!r.again) S.text = '';
  keepDraft();
  if (r.again) {
    go('film');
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
    go(ready() ? 'film' : 'lyrics');
    return;
  }
  const r = loadLyrics(t, $('film').checked);
  if (r === 'none') {
    say('没有读到歌词，请检查一下。', 1);
    return;
  }
  /* 新的歌去挑样子；在原来的歌词上改的，回到歌词看改了哪里 */
  go(['kept', 'some', 'guess'].includes(r) ? 'lyrics' : 'pick');
  if (r === 'kept') say('歌词更新了，每一句的时间都没有动。');
  if (r === 'guess') say('没改的句子都没有动。改过的标着“没听清”，点“重新对准”跟着点一遍就好。');
  if (r === 'timed') {
    const un = S.lines.length - show.length;
    say(`读到 ${S.lines.length} 句，时间用的是歌词里写的${un ? `，其中 ${un} 句没写时间` : ''}。`);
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
        if (page !== 'home') go('home');
        $('lyr').value = x;
        startForm();
        if (buf) begin();
      }
    };
  if (a && buf && S.lines.length) confirmNew('换一首歌？', '换掉', go);
  else go();
}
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
  go('film');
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
