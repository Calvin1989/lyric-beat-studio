/* 我的项目。看起来每个项目都一样，点哪个开哪个；存的时候，手上这个存在 store.js 和 keep.js 里，
   其余的整个收在这里。换的时候先把手上的收好，再拿出要的，拿出来放稳了才从这里去掉，中途关掉网页也不会丢 */
const NOW = 'now'; /* 手上这个在列表里的编号 */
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
const getRec = id => shelfDb('readonly', s => s.get(id)).catch(() => null);
async function putRec(P) {
  try {
    await shelfDb('readwrite', s => s.put(P));
    bus.emit('shelf');
    return true;
  } catch (e) {
    console.warn(e);
    return false;
  }
}
/* 全部项目：编号、名字、最后改动的时间、小图、几句歌词。刚改过的在前面 */
async function projects() {
  const all = await shelfDb('readonly', s => s.getAll()).catch(() => []),
    L = all.filter(p => !p.gone).map(({ id, name, at, pic, n }) => ({ id, name, at, pic, n }));
  if (!S.demo && (buf || S.lines.length))
    L.push({ id: NOW, name: nameOf(S), at: +mem(WHEN) || Date.now(), pic: snapshot(), n: S.lines.length });
  return L.sort((a, b) => b.at - a.at);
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
const newRec = () => 'p' + newId();
/* 手上的项目包成一份。没有歌的返回空 */
async function recNow() {
  const P = await packUp().catch(() => null);
  if (!P || !P.song) return null;
  const v = await keptFile('voc');
  return {
    ...P,
    voc: v && v.file === S.file ? v : null,
    id: newRec(),
    at: +mem(WHEN) || Date.now(),
    name: nameOf(S),
    n: S.lines.length,
    pic: snapshot()
  };
}
/* 把手上的项目收好。存不下返回假 */
async function stow() {
  const P = await recNow();
  return !!P && putRec(P);
}
/* 换别的之前，先把手上的收好。没有内容、或者收好了，返回真。只有歌词没有歌的收不了 */
async function park() {
  if (S.demo) return true;
  if (!buf) return !S.lines.length && !draftOf();
  cancelRun();
  stop();
  return stow();
}
/* 打开列表里的一个。手上的要先收好 */
async function takeDown(id) {
  const P = await getRec(id);
  if (!P) return;
  const r = await unpackTo({ ...P, state: { ...blank(), ...P.state } });
  if (!r) return;
  mem(WHEN, P.at);
  /* 歌和素材全都放稳了，才从架子上去掉 */
  if (r.ok && !r.lost && !unkept.size) await shelfDb('readwrite', s => s.delete(id)).catch(() => {});
  say(r.ok ? (P.draft ? '上次还有一份没更新的歌词，在这里。' : '') : '这个项目里的歌读不出来，请重新选一下歌曲。', 1);
}
/* 副本叫什么：“歌名 副本”，有了就“歌名 副本 2” */
async function copyName(was) {
  const m = was.match(/^(.*?) 副本(?: (\d+))?$/),
    root = m ? m[1] : was,
    N = (await projects()).map(p => p.name);
  let n = 1,
    name = root + ' 副本';
  while (N.includes(name)) name = `${root} 副本 ${++n}`;
  return name;
}
/* 编辑时复制：原来的收好，手上接着改的变成副本。撤销记录从副本重新开始，不会退回到原来那份上 */
async function copyProject() {
  const name = await copyName(nameOf(S));
  if (!(await stow())) return false;
  S.name = name;
  mem(WHEN, null);
  forgetSteps();
  commit();
  return true;
}
/* 在列表里复制、改名、删除。id 是 NOW 时就是手上这个 */
async function copyRec(id) {
  const P = id === NOW ? await recNow() : await getRec(id);
  if (!P) return false;
  const name = await copyName(P.name);
  return putRec({ ...P, id: newRec(), name, state: { ...P.state, name }, at: Date.now() });
}
async function nameRec(id, name) {
  if (id === NOW) {
    const at = mem(WHEN);
    S.name = name;
    commit();
    mem(WHEN, at);
    return;
  }
  const P = await getRec(id);
  if (!P) return;
  const state = { ...P.state, name };
  await putRec({ ...P, state, name: nameOf(state) });
}
/* 删除只是先藏起来，点“撤销”就回来；真正删掉要等下次打开网页。返回架子上的编号，浏览器存不下时返回空 */
async function dropRec(id) {
  const P = id === NOW ? await recNow() : await getRec(id);
  if (!P || !(await putRec({ ...P, gone: true }))) return '';
  if (id === NOW) fresh();
  return P.id;
}
const bringBack = async id => putRec({ ...(await getRec(id)), gone: false });
async function sweepGone() {
  const all = await shelfDb('readonly', s => s.getAll()).catch(() => []);
  for (const p of all) if (p.gone) await shelfDb('readwrite', s => s.delete(p.id)).catch(() => {});
}
