/* 选模板：它在听歌，人在选。先点“使用这套模板”也行，听完自动打开工作区 */
let chosen = false;
function openFilm() {
  chosen = false;
  if (ready()) {
    go('lyrics');
    start(0);
  } else go('lyrics');
}
function pickForm() {
  if (page !== 'pick') return;
  $('pickJ').hidden = !working;
  $('pickT').textContent = !working ? '选择模板' : chosen ? '好，听完就打开' : '正在听歌，先选一套模板';
  $('pickGo').disabled = chosen && working;
  $('pickGo').textContent = chosen && working ? '马上就好' : '使用这套模板';
  if (chosen && !working) openFilm();
}
bus.on('step', p => {
  if (p !== 'pick') return;
  chosen = false;
  pickForm();
});
bus.on('state', pickForm);
bus.on('job', (s, v) => {
  if (!s) return;
  $('pickJ').children[0].textContent = `${s} ${Math.round(v * 100)}%`;
  $('pickJ').children[1].value = v;
});
$('pickJ').lastChild.onclick = () => $('jobX').click();
$('pickGo').onclick = () => {
  chosen = true;
  if (working) pickForm();
  else openFilm();
};
