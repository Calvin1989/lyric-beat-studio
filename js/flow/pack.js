/* 一个项目的全部东西：数据、歌、照片视频、字体、听歌的结果。
   存成文件（project.js）和放进“我的项目”（shelf.js）都从这里拿，打开时也都交给这里 */
async function packUp() {
  flush();
  const media = {};
  for (const id of mediaIds()) {
    if (id === S.film) continue; /* 就是歌曲文件，不用存两份 */
    const f = await keptFile(id);
    if (f) media[id] = f;
  }
  const h = await keptFile('heard');
  return {
    state: JSON.parse(JSON.stringify(S)),
    song: await keptFile('song'),
    font: S.own && (await keptFile(S.own.id)),
    media,
    heard: h && h.file === S.file ? h : null,
    past,
    draft: draftOf()
  };
}
/* 换成另一个项目。返回 { ok 有没有歌, lost 有几个照片没读出来 }；中途又换了别的，返回 null */
async function unpackTo({ state, song, font, media = {}, heard: h, voc: v, past: old, draft }) {
  let b = null,
    lost = 0;
  if (song)
    try {
      b = await AC().decodeAudioData(await song.arrayBuffer());
    } catch (e) {}
  fresh();
  setState(state);
  await dropKept();
  if (S.own && font) {
    await keepFile(S.own.id, font);
    await putFont(S.own.id, font).catch(() => {});
  }
  if (S.film && song) await addMedia(S.film, song).catch(() => lost++);
  for (const id in media)
    try {
      await addMedia(id, media[id]);
      await keepFile(id, media[id]);
    } catch (e) {
      lost++;
    }
  if (song && b) {
    await keepFile('song', song);
    if (!S.file) S.file = song.name;
    if (!(await useBuffer(b))) return null;
    if (!S.baked && S.lines.some(x => x.t != null)) settle(false);
  }
  if (h) await keepFile('heard', h);
  if (v) await keepFile('voc', v);
  setPast(old);
  keepPast('打开时');
  putDraft(draft);
  forgetSteps();
  keepLook();
  refresh();
  commit();
  bus.emit('opened');
  bus.emit('words');
  return { ok: !!b, lost };
}
