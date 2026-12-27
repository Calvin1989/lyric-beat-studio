/* 只处理能按文件名唯一配对、每句有时间的歌曲。用正常项目流程逐首建立，保存失败就停在当前项目。 */
let batchRows = [], batchRunning = false, batchStop = false, batchStyles = [];
const batchReady = () => batchRows.filter(x => x.ready && !x.done);
function batchForm() {
  for (const id of ['batchChoose','batchRatio','batchStyle','batchRender']) $(id).disabled = batchRunning;
  $('batchGo').disabled = batchRunning || !batchReady().length;
  $('batchClose').textContent = batchRunning ? '停止制作' : '关闭';
}
$('batchOpen').onclick = () => {
  batchStyles = styles_();
  $('batchStyle').replaceChildren(...TEMPLATES.map(t => new Option(t.n,t.id)),
    ...batchStyles.map((o,i) => new Option('我的模板 · ' + o.n,'own-' + i)));
  $('batchRatio').replaceChildren(...Object.keys(RATIOS).map(k => new Option(RATIOS[k][0],k)));
  $('batchRatio').value = S.ratio;
  $('batchNote').textContent = '逐句歌词的字级时间会估算，建议先看成片。';
  $('batchList').replaceChildren();
  batchRows = [];
  batchForm();
  $('dBatch').showModal();
};
$('batchChoose').onclick = () => $('batchFiles').click();
onFiles('batchFiles', files => {
  const groups = new Map();
  for (const f of files) {
    const name = f.name.replace(/\.[^.]+$/, '').normalize().toLowerCase();
    if (!groups.has(name)) groups.set(name,{ name, songs:[], lyrics:[] });
    const g = groups.get(name);
    if (/\.(lrc|srt|vtt|ttml|yrc)$/i.test(f.name)) g.lyrics.push(f);
    else if (/^audio\//.test(f.type) || /\.(mp3|wav|m4a|ogg|opus|flac|aac)$/i.test(f.name)) g.songs.push(f);
  }
  batchRows = [...groups.values()];
  $('batchList').replaceChildren(...batchRows.map(x => {
    const row = mk('div'), reason = x.songs.length !== 1 ? (x.songs.length ? '音源重名' : '缺少歌曲') :
      x.lyrics.length !== 1 ? (x.lyrics.length ? '歌词重名' : '缺少歌词') : '';
    x.ready = !reason;
    x.status = mk('small', '', reason || '已配对');
    row.append(mk('span','',x.name), x.status);
    return row;
  }));
  $('batchNote').textContent = '可制作 ' + batchReady().length + ' 首。未配对的文件会跳过。';
  batchForm();
});
$('dBatch').oncancel = e => {
  if (!batchRunning) return;
  e.preventDefault();
  $('batchClose').click();
};
$('batchClose').onclick = () => {
  if (batchRunning) {
    batchStop = true;
    if (busy) setQuit(true);
    $('batchNote').textContent = '正在停止，已做好的项目保留。';
  } else $('dBatch').close();
};
$('dBatch').onclose = () => { batchRows = []; $('batchList').replaceChildren(); };
$('batchGo').onclick = async () => {
  if (batchRunning || busy || taken || working || page !== 'home') return;
  const style = $('batchStyle').value, own = style.startsWith('own-'),
    render = $('batchRender').checked, todo = batchReady();
  batchStop = false;
  batchRunning = true;
  batchForm();
  let current, note = '';
  try {
    for (const [i,x] of todo.entries()) {
      if (batchStop || taken) break;
      current = x;
      $('batchNote').textContent = '正在处理第 ' + (i+1) + ' 首，共 ' + todo.length + ' 首';
      x.status.textContent = '读取中';
      const text = asLrc(await readText(x.lyrics[0])), rows = parse(text,'');
      if (!rows.length || rows.some(q => !Number.isFinite(q.t))) {
        x.status.textContent = '需逐句时间';
        continue;
      }
      const d = await readSong(x.songs[0]);
      if (!d || rows.every(q => q.t >= d.b.duration)) {
        x.status.textContent = d ? '歌词超出音源' : '无法读取音源';
        continue;
      }
      if (batchStop || taken) break;
      if (unkept.size || !(await park())) {
        note = '当前项目未能完整保存。已停止，请先把项目保存到文件。';
        break;
      }
      if (taken || batchStop) break;
      if (!(await loadSong(d))) throw Error('song');
      putDraft('');
      S.ratio = $('batchRatio').value;
      if (loadLyrics(text,false,'',own ? '' : style) !== 'timed') throw Error('lyrics');
      if (own) wear(batchStyles[+style.slice(4)]);
      S.plain = true;
      after();
      refresh();
      if (!(await keepFile('song', d.f))) {
        note = '空间不足，已停止。请先保存当前项目。';
        x.status.textContent = '需手动保存';
        break;
      }
      x.done = true;
      x.status.textContent = '已建项目';
      if (render && !batchStop && !taken) {
        go('export');
        x.status.textContent = '导出中';
        const r = await make(false,0,dur);
        if (r) {
          const result = await saveFile(fileName(' ' + (i+1) + extOf_(r)),r.f);
          x.status.textContent = hosted ? result : '已发起下载';
        } else x.status.textContent = '已建项目，视频未导出';
        go('home');
      }
    }
  } catch (e) {
    console.warn(e);
    if (current) current.status.textContent = '处理中断';
    note = '制作中断，请在我的项目里检查进度。';
  } finally {
    if (current?.status.textContent === '读取中') current.status.textContent = '未处理';
    batchRunning = false;
    batchForm();
    $('batchNote').textContent = note || (taken || batchStop ? '已停止。' : '本轮完成。') +
      '已建 ' + batchRows.filter(x => x.done).length + ' 个项目，可单独打开检查。';
    if (page === 'export' && !busy) go('home');
    mineForm();
  }
};
