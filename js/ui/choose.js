/* 挑样子：它在听歌，人在挑。先点“就用这个”也行，听完自动打开成片 */
let chosen = false;
function openFilm() {
  chosen = false;
  if (ready()) {
    go('film');
    start(0);
  } else go('lyrics');
}
function pickForm() {
  if (page !== 'pick') return;
  $('pickJ').hidden = !working;
  $('pickT').textContent = !working ? '挑一个样子' : chosen ? '好，听完就打开' : '趁这会儿，挑一个样子';
  $('pickGo').disabled = chosen && working;
  $('pickGo').textContent = chosen && working ? '马上就好' : '就用这个';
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
