/* 自己的照片和视频。照片抠出主角贴进画里，视频整段当背景 */
/* 存下一个文件，返回编号；打不开就说一声，返回空 */
async function takeMedia(f) {
  const id = newId();
  try {
    await addMedia(id, f);
  } catch (e) {
    say(`“${f.name}”打不开。照片请用 JPG、PNG、WebP，视频请用 MP4。`, 1);
    return null;
  }
  if (!S.demo) keepFile(id, f);
  return id;
}
/* 照片的小图都在一张大图里，按 CUTOUTS 里的顺序排，一格 72，一行 12 个。用背景图，不用等它载入再画 */
function cutCell(id, z) {
  const e = mk('i', 'cut1'),
    p = pickOf(id);
  e.style.cssText = `width:${z}px;height:${z}px;`;
  if (!p) {
    if (MEDIA[id]) e.append(smallOf(MEDIA[id], z * 2));
    return e;
  }
  let i = p.n;
  for (const k in CUTOUTS) {
    if (k === p.id) break;
    i += CUTOUTS[k].length;
  }
  e.style.background = `url(lib/cutouts/small.webp) ${-(i % 12) * z}px ${-Math.floor(i / 12) * z}px/${z * 12}px auto`;
  return e;
}
function smallOf(m, n) {
  const c = mk('canvas'),
    k = n / Math.max(m.w, m.h);
  c.width = c.height = n;
  c.getContext('2d').drawImage(pic(m), (n - m.w * k) / 2, (n - m.h * k) / 2, m.w * k, m.h * k);
  return c;
}
/* 一张张抠好存起来，返回编号。抠不出主角的照原样用 */
async function snipAll(fs) {
  const ids = [];
  let miss = 0;
  for (const [i, f] of fs.entries()) {
    say(`正在抠第 ${i + 1} 张，共 ${fs.length} 张${snipP ? '' : '。第一次要先准备一下'}……`, 1);
    let q = f;
    try {
      const r = await snipOut(f);
      q = r.f;
      if (!r.ok) miss++;
    } catch (e) {
      console.warn(e);
      miss++;
    }
    const id = await takeMedia(q);
    if (id) ids.push(id);
  }
  if (ids.length)
    say(miss ? `${miss} 张没认出主角，整张贴上去。主体清楚、背景简单的照片效果最好。` : ids.length > 1 ? `${ids.length} 张都抠好了。` : '抠好了。');
  return ids;
}
/* 一批背景分给整首歌的每一段，重复的段落用同一张 */
function giveBacks(ids) {
  const G = [];
  for (const s of secList()) {
    let q = G.find(q => sameSec(q.keys, s.keys));
    if (!q) G.push((q = { keys: s.keys, L: [] }));
    q.L.push(...s.L);
  }
  G.forEach((q, i) => q.L.forEach(x => (S.lines[x.i].at = ids[i % ids.length])));
}
async function addOwn(fs) {
  const song = whole,
    faces = fs.filter(f => !isVideo(f)),
    backs = fs.filter(isVideo),
    A = faces.length ? await snipAll(faces) : [],
    B = [];
  for (const f of backs) {
    const id = await takeMedia(f);
    if (id) B.push(id);
  }
  if (song !== whole || !S.lines.length || !(A.length || B.length)) return;
  melt();
  if (A.length) S.mine = [...S.mine, ...A].slice(-60);
  if (B.length) giveBacks(B);
  after();
  tidyMedia();
  say(
    (A.length ? `放进了 ${A.length} 张照片，没唱到具体东西的句子会轮着贴它们。` : '') +
      (B.length ? `${B.length} 个背景已经分给每一段。` : '') +
      '想指定某一句，选中它，在右边改。'
  );
}
$('mineGo').onclick = $('doneMine').onclick = () => $('fMine').click();
onFiles('fMine', addOwn);
/* 歌曲文件本身是视频时，可以把它的画面当背景 */
$('filmGo').onclick = () => {
  melt();
  for (const x of S.lines) x.at = S.film;
  after();
  showOff();
};
function ownForm() {
  const A = S.mine.filter(id => MEDIA[id]),
    B = [...new Set(S.lines.map(x => x.at))].filter(id => MEDIA[id]);
  $('mineP').replaceChildren(
    ...[...A, ...B].map(id => {
      const b = mk('button', 'quiet');
      b.title = `${B.includes(id) ? '当背景的' : '抠下来贴的'}，点一下去掉`;
      b.append(cutCell(id, 56));
      b.onclick = () => {
        melt();
        S.mine = S.mine.filter(q => q !== id);
        for (const x of S.lines) if (x.at === id) delete x.at;
        after();
        tidyMedia();
      };
      return b;
    })
  );
  $('doneMine').textContent = A.length + B.length ? `我的照片 ${A.length + B.length}` : '用自己的照片';
  $('filmGo').hidden = !MEDIA[S.film] || S.lines.every(x => x.at === S.film);
}
bus.on('step side edited refresh', ownForm);
