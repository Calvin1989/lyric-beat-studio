/* 选进来、拖进来的文件都到这里，看是什么，再交给该管的地方。
   一次可以拖好几样：照片归照片，歌词归歌词，剩下的才是歌。
   vid 是视频怎么算：true 当背景，null 当歌，不给就看现在开着哪一栏，说不准的问一句 */
/* 暂存素材只属于这一次读入的完整音源。截取一段时 buf 会变，whole 不变。 */
let pendingPics = null;
function queuePics(files) {
  if (!files.length) return;
  if (pendingPics && pendingPics.song === whole) pendingPics.files.push(...files);
  else pendingPics = { song: whole, files: [...files] };
  applyPics();
}
function applyPics() {
  if (!pendingPics) return;
  if (page === 'home' || (pendingPics.song && pendingPics.song !== whole)) {
    pendingPics = null;
    return;
  }
  if (!pendingPics.song && whole) pendingPics.song = whole;
  if (!onEdit() || !ready() || working || busy || S.demo) return;
  const { files } = pendingPics;
  pendingPics = null;
  spreadMedia(files);
}
bus.on('step state', applyPics);
function chooseFiles(A, T, P, vid) {
  for (const [id, list] of [['mainAudio', A], ['mainLyrics', T]]) {
    $(id).parentElement.hidden = !list.length;
    $(id).replaceChildren(...list.map((f, n) => new Option(f.name, n)));
  }
  $('filesNote').textContent = '只导入选中的文件。' + (P.length ? P.length + ' 张图片将用作背景。' : '');
  $('filesCancel').onclick = () => $('dFiles').close();
  $('filesUse').onclick = () => {
    $('dFiles').close();
    takeFiles([A[$('mainAudio').value], T[$('mainLyrics').value], ...P].filter(Boolean), vid);
  };
  $('dFiles').showModal();
}
async function takeFiles(fs, vid) {
  const demo = S.demo;
  if (vid === undefined) vid = sideOn('bg', 'photo');
  await leaveDemo();
  const z = fs.find(f => /\.zip$/i.test(f.name));
  if (z) {
    leaveFor(() => openProject(z));
    return;
  }
  const isT = f => /\.(lrc|srt|vtt|txt|yrc|ttml)$/i.test(f.name),
    isP = f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|avif|heic)$/i.test(f.name) || (vid && isVideo(f)),
    isA = f =>
      /^(audio|video)\//.test(f.type) ||
      /\.(mp3|flac|wav|m4a|aac|ogg|opus|wma|ape|mp4|mov|webm|m4v|ncm|mgg|mflac|kgm|qmc\w*)$/i.test(f.name),
    T = fs.filter(isT),
    t = T[0],
    P = fs.filter(isP),
    A = fs.filter(f => !isT(f) && !isP(f) && isA(f)),
    a = A[0];
  if (A.length > 1 || T.length > 1) return chooseFiles(A, T, P, vid);
  const x = t ? asLrc(await readText(t)) : '';
  if (a && isVideo(a) && ready() && onEdit() && !demo && vid !== null) {
    dropped = fs;
    $('dropN').textContent = a.name;
    $('dDrop').showModal();
    return;
  }
  if (a) {
    const d = await readSong(a);
    if (!d) return;
    /* 新项目还没放歌词，又选了一首：就是选错了，直接换掉 */
    if (page === 'song' && !S.lines.length && (!buf || !draftOf())) await openSong(d, x, P);
    else await leaveFor(() => openSong(d, x, P));
  } else if (t) {
    if (multiCue(x)) {
      go('song');
      $('lyr').value = x;
      songForm();
      keepDraft();
      queuePics(P);
      say('读到多行字幕。请确认第二行是正文还是译文，再开始。');
      return;
    }
    if (buf && S.lines.length && !demo) {
      zhAs = S.zhAs;
      await putLyrics(x);
      queuePics(P);
    } else {
      go('song');
      $('lyr').value = x;
      songForm();
      keepDraft();
      queuePics(P);
      begin();
    }
  } else if (P.length) {
    if (ready() && !demo) {
      if (!S.plain) openSide('photo');
      spreadMedia(P);
    } else if (page === 'song' && buf) {
      queuePics(P);
      say('已暂存 ' + P.length + ' 张图片，歌词对好后用作背景。');
    } else say('请先选歌，或把图片和歌曲一起拖进来。', 1);
  } else say(`“${fs[0].name}”用不上。这里可以放歌曲、视频、照片，还有 LRC、SRT、TXT、YRC、TTML 歌词。`, 1);
}
/* 做到一半拖进来一段视频：是新的歌，还是当背景 */
let dropped = [];
for (const [id, v] of [
  ['dropSong', null],
  ['dropBg', true]
])
  $(id).onclick = () => {
    $('dDrop').close();
    takeFiles(dropped, v);
  };
onFiles('fSong', takeFiles);
onFiles('fLyr', takeFiles);
const dragging = on => document.body.classList.toggle('dropping', on && !busy);
addEventListener('dragover', e => {
  e.preventDefault();
  if ([...e.dataTransfer.types].includes('Files')) dragging(true);
});
addEventListener('dragleave', e => e.relatedTarget || dragging(false));
addEventListener('drop', e => {
  e.preventDefault();
  dragging(false);
  if (e.dataTransfer.files.length && !busy && !taken && !document.querySelector('dialog[open]')) takeFiles([...e.dataTransfer.files]);
});
