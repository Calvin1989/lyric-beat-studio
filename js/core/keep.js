/* 存在浏览器里的文件：歌、听歌的结果、照片和视频。读、写、清理都只走这里。
   song 是歌，heard 是听歌的结果，past 是以前的版本，m 开头的是照片和视频 */
const idb = (mode, fn) =>
  new Promise((ok, no) => {
    const r = indexedDB.open('lyric-studio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      try {
        const T = r.result.transaction('f', mode),
          q = fn(T.objectStore('f'));
        /* 写的时候等整笔写完才算数，光是收下还可能写不进去 */
        if (mode === 'readwrite') T.oncomplete = () => ok(q.result);
        else q.onsuccess = () => ok(q.result);
        q.onerror = () => no(q.error);
        T.onabort = () => no(T.error);
      } catch (e) {
        no(e);
      }
    };
  });
/* 存不进去也不影响这次使用，只是下次打开要重新选文件，所以要让人知道。unkept 是没存下的歌和照片 */
const unkept = new Set(),
  keepFile = (id, f) =>
    idb('readwrite', s => s.put(f, id)).then(
      () => {
        unkept.delete(id);
        return true;
      },
      () => {
        if (['heard', 'voc', 'past'].includes(id)) return false; /* 听歌的结果没了可以重新听，旧版本没了不影响现在的 */
        unkept.add(id);
        bus.emit('unkept', id);
        return false;
      }
    ),
  keptFile = id => idb('readonly', s => s.get(id)).catch(() => null),
  dropKept = () => {
    unkept.clear();
    return idb('readwrite', s => s.clear()).catch(() => {});
  };
/* 用不到的照片和视频从浏览器里删掉，不然换过的会一直占着地方 */
async function pruneKept(used) {
  const K = (await idb('readonly', s => s.getAllKeys()).catch(() => null)) || [];
  for (const k of K) if (/^m\w{4,30}$/.test(k) && !used.has(k)) await idb('readwrite', s => s.delete(k)).catch(() => {});
}
