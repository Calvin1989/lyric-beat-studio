/* 在线版：把页面和识别模型存进浏览器，第二次打开不用再下载，断网也能用。真正存取的是根目录的 sw.js。
   直接双击 index.html 打开时，文件本来就在电脑上，用不着 */
const canKeep = 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
if (canKeep) {
  const l = document.createElement('link');
  l.rel = 'manifest';
  l.href = 'manifest.webmanifest';
  document.head.append(l);
  /* 等这一页要用的都到了再存，不和它们抢网速 */
  const keep = () => navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));
  document.readyState === 'complete' ? keep() : addEventListener('load', keep, { once: true });
}
/* 识别模型是不是已经在手边了 */
async function modelKept(file) {
  if (!canKeep) return true;
  try {
    return !!(await caches.match(file));
  } catch (e) {
    return false;
  }
}
/* 请浏览器空间不够时别先清掉我们存的歌和模型 */
const holdOn = () => navigator.storage?.persist?.().catch(() => {});
