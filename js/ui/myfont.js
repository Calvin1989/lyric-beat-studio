/* 导入自己的字体：TTF、OTF、WOFF 都行，只存在这个浏览器和项目文件里 */
$('ownGo').onclick = () => $('fFont').click();
$('fFont').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const id = newId();
  try {
    await putFont(id, f);
  } catch (err) {
    say(`“${f.name}”读不出来，请换成 TTF、OTF 或 WOFF 格式的字体。`, 1);
    return;
  }
  if (!S.demo) await keepFile(id, f);
  S.own = { id, n: f.name.replace(/\.[^.]+$/, '').slice(0, 60) };
  bus.emit('words');
  relook();
  showOff();
};
$('ownNo').onclick = () => {
  S.own = null;
  relook();
};
function ownForm() {
  if (page !== 'look') return;
  $('ownF').hidden = !S.own;
  if (!S.own) return;
  $('ownN').textContent = S.own.n;
  $('ownN').style.fontFamily = `"${S.own.id}"`;
}
bus.on('step edited look fonts', ownForm);
