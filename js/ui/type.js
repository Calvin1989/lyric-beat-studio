/* “样子”里的字：字体、大小、译文，整首歌一起改。还有“换一批画面” */
fillSelect('face', FONTS, [['', '']]);
$('face').onchange = e => {
  melt();
  S.face = e.target.value === '' ? null : +e.target.value;
  bus.emit('words');
  after();
  showOff();
};
$('size').oninput = e => {
  S.size = +e.target.value;
  cache.clear();
  typeForm();
  paint();
};
$('size').onchange = () => after();
$('trOn').onchange = e => {
  melt();
  S.trOn = e.target.checked;
  after();
  showOff();
};
$('dice').onclick = $('doneDice').onclick = () => {
  melt();
  S.seed = (S.seed + 1) % 1e6;
  after();
  showOff();
  say('换了一批，不喜欢可以再点，也可以撤销。');
};
function typeForm() {
  if (!onEdit()) return;
  $('face').value = S.face ?? '';
  $('face').options[0].textContent = `按颜色配（${FONTS[skinNow().font].n}）`;
  $('size').value = S.size;
  $('sizeV').textContent = Math.round(S.size * 100) + '%';
  $('trF').hidden = !S.lines.some(x => x.tr);
  $('trOn').checked = S.trOn;
}
bus.on('step side edited', typeForm);
