/* 我的项目：正在做的只有一个，其余的整个收在浏览器里，点一下就换过去。
   换的时候先把手上的收好，再拿出要的，拿出来放稳了才从架子上去掉，中途关掉网页也不会丢 */
const shelfDb = (mode, fn) =>
  new Promise((ok, no) => {
    const r = indexedDB.open('lyric-studio-shelf', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const T = r.result.transaction('p', mode),
        q = fn(T.objectStore('p'));
      T.oncomplete = () => {
        r.result.close();
        ok(q.result);
      };
      T.onerror = T.onabort = () => {
        r.result.close();
        no(T.error);
      };
    };
  });
/* 架子上有哪些：编号、名字、时间、小图。先放的在后面 */
async function shelfList() {
  try {
    return (await shelfDb('readonly', s => s.getAll()))
      .map(({ id, name, at, pic, n }) => ({ id, name, at, pic, n }))
      .sort((a, b) => b.at - a.at);
  } catch (e) {
    return [];
  }
}
/* 小图：从中间挑一句画下来 */
function snapshot() {
  const s = show[show.length >> 1];
  if (!s) return '';
  try {
    const a = mk_(S.ratio),
      c = mk_();
    onCanvas(a, () => frame(Math.max(s.t, s.end - 0.2)));
    c.height = 180;
    c.width = Math.round((180 * a.width) / a.height);
    c.getContext('2d').drawImage(a, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } catch (e) {
    return '';
  }
}
function mk_(v) {
  const c = document.createElement('canvas');
  if (v) sizeCanvas(v, c);
  return c;
}
/* 把手上的项目存一份到架子上。存不下返回假 */
async function stow() {
  try {
    const P = await packUp();
    if (!P.song) return false;
    const v = await keptFile('voc');
    await shelfDb('readwrite', s =>
      s.put({
        ...P,
        voc: v && v.file === S.file ? v : null,
        id: 'p' + Date.now().toString(36),
        at: Date.now(),
        name: nameOf(S),
        n: S.lines.length,
        pic: snapshot()
      })
    );
    bus.emit('shelf');
    return true;
  } catch (e) {
    console.warn(e);
    return false;
  }
}
/* 换别的歌之前，先把手上的收好。没有内容、或者收好了，返回真 */
async function park() {
  if (S.demo || !buf || (!S.lines.length && !draftOf())) return true;
  cancelRun();
  stop();
  return stow();
}
/* 复制一份：现在的样子收进架子，手上接着改的变成副本。撤销记录从副本重新开始，不会退回到原来那份上 */
async function copyProject() {
  const was = nameOf(S),
    m = was.match(/^(.*?) 副本(?: (\d+))?$/),
    root = m ? m[1] : was,
    N = [was, ...(await shelfList()).map(p => p.name)];
  if (!(await stow())) return false;
  let n = 1,
    name = root + ' 副本';
  while (N.includes(name)) name = `${root} 副本 ${++n}`;
  S.name = name;
  forgetSteps();
  commit();
  return true;
}
async function takeDown(id) {
  await leaveDemo();
  const P = await shelfDb('readonly', s => s.get(id)).catch(() => null);
  if (!P) return false;
  if (!(await park())) return false;
  const r = await unpackTo({ ...P, state: { ...blank(), ...P.state } });
  if (!r) return false;
  /* 歌和素材全都放稳了，才从架子上去掉 */
  if (r.ok && !r.lost && !unkept.size) await throwAway(id);
  say(
    r.ok ? (P.draft ? '换过来了。上次还有一份没更新的歌词，在这里。' : '换过来了，接着做。') : '这个项目里的歌读不出来，请重新选一下歌曲。',
    1
  );
  return true;
}
async function throwAway(id) {
  await shelfDb('readwrite', s => s.delete(id)).catch(() => {});
  bus.emit('shelf');
}
