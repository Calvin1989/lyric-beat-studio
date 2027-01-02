/* 小工具：不依赖任何别的文件 */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  out = x => 1 - (1 - clamp(x)) ** 3;
const rnd = n => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const pad = n => String(n).padStart(2, '0');
const fmt = t => {
  t = Math.max(0, t || 0);
  return Math.floor(t / 60) + ':' + pad(Math.floor(t % 60));
};
const stamp = t => {
  t = Math.max(0, Math.round(t * 100));
  return pad(Math.floor(t / 6000)) + ':' + pad(Math.floor(t / 100) % 60) + '.' + pad(t % 100);
};
const lastOf = a => a[a.length - 1];
const isC = s => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(s);
const keyOf = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/* 苹果的手机和平板。平板报自己是 Mac，靠能触摸认出来 */
const IOS = (n => !!n && (/iPhone|iPad|iPod/.test(n.userAgent) || (/Mac/.test(n.platform) && n.maxTouchPoints > 1)))(globalThis.navigator);
/* 内存有多宽裕，电脑算 1。苹果的手机、平板一共只给网页三百多兆画图，比别的手机还少 */
const ROOM = IOS ? 0.25 : /Mobi|Android/.test(globalThis.navigator?.userAgent || '') ? 0.4 : 1;
