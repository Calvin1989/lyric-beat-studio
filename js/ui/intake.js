/* 选进来、拖进来的文件都到这里，看是什么，再交给该管的地方。
   一次可以拖好几样：照片归照片，歌词归歌词，剩下的才是歌。
   vid 是视频怎么算：true 当背景，null 当歌，不给就看现在开着哪一栏，说不准的问一句 */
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
    t = fs.find(isT),
    P = fs.filter(isP),
    a = fs.find(f => !isT(f) && !isP(f) && isA(f)),
    x = t ? asLrc(await readText(t)) : '';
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
    if (page === 'song' && !S.lines.length && (!buf || !draftOf())) openSong(d, x);
    else leaveFor(() => openSong(d, x));
  } else if (t) {
    if (buf && S.lines.length && !demo) {
      zhAs = S.zhAs;
      putLyrics(x);
    } else {
      go('song');
      $('lyr').value = x;
      songForm();
      keepDraft();
      begin();
    }
  } else if (P.length) {
    if (ready() && !demo) {
      if (!S.plain) openSide('photo');
      spreadMedia(P);
    } else say('照片先留着，等歌词对好时间，再拖进来。', 1);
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
  if (e.dataTransfer.files.length && !busy && !taken) takeFiles([...e.dataTransfer.files]);
});
