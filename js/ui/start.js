/* 第 1 步：放歌、贴歌词 */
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
    same = has && S.lines.length && t === lyricText().trim();
  $('go').disabled = !has || !t;
  $('go').textContent = same ? '继续' : has && S.lines.length ? '更新歌词' : '开始对节拍';
  $('filmF').hidden = !has || !S.film || !!S.lines.length;
  $('go').classList.toggle('ready', has && !!t);
}
bus.on('state', startForm);
bus.on('step', n => {
  if (n === 1) {
    $('lyr').value = S.demo ? '' : lyricText();
    $('goNote').textContent = '';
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
  if (S.lines.length && t.trim() === lyricText().trim()) {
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
    say(`读到 ${S.lines.length} 句，歌词自带时间，已经对上。`);
    start(0);
  }
  refreshState();
}
async function pick(fs) {
  fs = [...fs];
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
      if (S.demo) closeSong();
      if (a) openSong(a, x);
      else if (t) {
        if (stepNo !== 1) goStep(1);
        $('lyr').value = x;
        startForm();
        if (buf) begin();
      }
    };
  if (a && !S.demo && buf && S.lines.length) confirmNew('换一首歌？', '换掉', go);
  else go();
}
$('pickSong').onclick = () => $('fSong').click();
$('impLyr').onclick = () => $('fLyr').click();
$('go').onclick = begin;
$('lyr').oninput = () => {
  $('goNote').textContent = '';
  startForm();
};
$('demoBtn').onclick = async () => {
  if (await openDemo()) {
    goStep(3);
    start(0);
  }
};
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
