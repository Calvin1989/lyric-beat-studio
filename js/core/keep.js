/* 存在浏览器里的文件：歌、听歌的结果、照片和视频。读、写、清理都只走这里。
   song 是歌，heard 是听歌的结果，m 开头的是照片和视频 */
const idb = (mode, fn) =>
  new Promise((ok, no) => {
    const r = indexedDB.open('lyric-studio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const q = fn(r.result.transaction('f', mode).objectStore('f'));
      q.onsuccess = () => ok(q.result);
      q.onerror = () => no(q.error);
    };
  });
/* 存不进去也不影响这次使用，只是下次打开要重新选文件 */
const keepFile = (id, f) => idb('readwrite', s => s.put(f, id)).catch(() => {}),
  keptFile = id => idb('readonly', s => s.get(id)).catch(() => null),
  dropKept = () => idb('readwrite', s => s.clear()).catch(() => {});
/* 用不到的照片和视频从浏览器里删掉，不然换过的会一直占着地方 */
async function pruneKept(used) {
  const K = (await idb('readonly', s => s.getAllKeys()).catch(() => null)) || [];
  for (const k of K) if (/^m\w{4,30}$/.test(k) && !used.has(k)) await idb('readwrite', s => s.delete(k)).catch(() => {});
}
