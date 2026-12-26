/* 界面的深浅色。颜色都写在 css/base.css 开头，这里只管切换，并把画布要用的几种读出来放进 skin。
   视频里的颜色和这里没有关系 */
const SKIN = 'lyric-skin',
  skin = {};
function readSkin() {
  const c = getComputedStyle(document.documentElement);
  for (const k of [
    'panel',
    'field',
    'stage',
    'line',
    'ink',
    'dim',
    'edge',
    'hot',
    'on',
    'act',
    'tip',
    'tipt',
    'ly',
    'lyt',
    'lyw',
    'wave',
    'wave2',
    'waveb',
    'beat',
    'pc',
    'pct',
    'seca',
    'secb',
    'cho',
    'chot',
    'clip',
    'ok'
  ])
    skin[k] = c.getPropertyValue('--' + k).trim();
}
const isDark = () => document.documentElement.dataset.skin === 'dark';
function setSkin(v) {
  document.documentElement.dataset.skin = v;
  mem(SKIN, v);
  readSkin();
  skinBtn();
  bus.emit('skin');
}
const skinBtn = () => {
  const t = isDark() ? '换成浅色界面' : '换成深色界面';
  $('skin').title = t;
  setIcon($('skin'), isDark() ? 'sun' : 'moon', t);
};
readSkin();
/* 滑块左边填色：谁改了值都跟着变，不管是手拖的还是代码写的 */
const rangeV = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
function fillRange(e) {
  const put = () => e.style.setProperty('--p', ((rangeV.get.call(e) - e.min) / (e.max - e.min)) * 100 + '%');
  Object.defineProperty(e, 'value', {
    get: () => rangeV.get.call(e),
    set: v => {
      rangeV.set.call(e, v);
      put();
    }
  });
  e.addEventListener('input', put);
  put();
}
document.querySelectorAll('input[type=range]').forEach(fillRange);
