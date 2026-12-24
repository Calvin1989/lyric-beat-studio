/* 改歌词时的“只听人声”。时间轴旁和跟着点里各有一个按钮，是同一个开关 */
let voxBusy = false;
async function soloVoice() {
  if (solo) {
    setSolo(null);
    return;
  }
  if (!buf || voxBusy || working || busy) return;
  voxBusy = true;
  voxForm();
  try {
    const b = await getVocals((v, s) => job(s, 0.3 + 0.7 * v));
    job('');
    if (b && page === 'lyrics') setSolo(b);
  } catch (e) {
    console.warn(e);
    job('');
    if (e.message !== 'stopped') say('没有分离成功，请再试一次。');
  }
  voxBusy = false;
  voxForm();
}
function voxForm() {
  for (const id of ['voxBtn', 'tapVox']) {
    press($(id), !!solo);
    $(id).disabled = voxBusy || working || S.demo || !buf;
  }
}
$('voxBtn').onclick = $('tapVox').onclick = soloVoice;
bus.on('solo state', voxForm);
/* 离开歌词面板就换回原来的歌，免得以为声音坏了 */
bus.on('step', n => {
  if (n !== 'lyrics') setSolo(null);
});
