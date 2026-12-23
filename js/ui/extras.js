/* “设计画面”的“更多”：水印、进度条、频谱 */
const optionsOf = O =>
  Object.entries(O)
    .map(([k, n]) => `<option value="${k}">${n}</option>`)
    .join('');
$('logoAt').innerHTML = optionsOf(SPOTS);
$('bar').innerHTML = optionsOf(BARS);
$('spec').innerHTML = optionsOf(SPECS);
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
$('fLogo').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  const id = f && (await takeMedia(f));
  if (!id) return;
  S.logo.img = id;
  after();
  tidyMedia();
};
$('logoNo').onclick = () => {
  S.logo.img = '';
  after();
};
function extraForm() {
  if (stepNo !== 3) return;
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
bus.on('step edited', extraForm);
