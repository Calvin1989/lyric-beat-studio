/* “装饰”里的水印、进度条、频谱 */
fillSelect('logoAt', SPOTS);
fillSelect('bar', BARS);
fillSelect('spec', SPECS);
/* 改的时候画面跟着变，改完才记一步 */
for (const [id, set, ev] of [
  ['logoT', e => (S.logo.t = e.value.trim()), 'oninput'],
  ['logoAt', e => (S.logo.at = e.value), 'onchange'],
  ['logoS', e => (S.logo.s = +e.value), 'oninput'],
  ['logoO', e => (S.logo.o = +e.value), 'oninput'],
  ['bar', e => (S.bar = e.value), 'onchange'],
  ['spec', e => (S.spec = e.value), 'onchange'],
  ['decoC', e => (S.deco = e.value), 'oninput']
]) {
  const done = () => {
      commit();
      extraForm();
      bus.emit('look');
    },
    go = e => {
      set(e.target);
      paint();
    };
  if (ev === 'onchange')
    $(id).onchange = e => {
      melt();
      go(e);
      done();
      if (id !== 'logoAt') showOff();
    };
  else {
    $(id).oninput = e => {
      go(e);
      if (id === 'logoT') $('logoF').hidden = !S.logo.t && !S.logo.img;
    };
    $(id).onchange = done;
  }
}
$('logoGo').onclick = () => $('fLogo').click();
onFiles('fLogo', async ([f]) => {
  const id = await takeMedia(f);
  if (!id) return;
  S.logo.img = id;
  after();
  tidyMedia();
});
$('logoNo').onclick = () => {
  S.logo.img = '';
  after();
};
function extraForm() {
  if (!sideOn('more')) return;
  const w = S.logo;
  if (document.activeElement !== $('logoT')) $('logoT').value = w.t;
  $('logoF').hidden = !w.t && !w.img;
  $('logoNo').hidden = !w.img;
  $('logoGo').textContent = w.img ? '换一张图片' : '加一张图片';
  $('logoAt').value = w.at;
  $('logoS').value = w.s;
  $('logoO').value = w.o;
  $('bar').value = S.bar;
  $('spec').value = S.spec;
  $('decoC').value = S.deco;
  $('decoF').hidden = !S.bar && !S.spec;
}
bus.on('step side edited', extraForm);
