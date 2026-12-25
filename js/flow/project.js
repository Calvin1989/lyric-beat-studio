/* 项目文件：一个普通的 zip，里面有 project.json、歌曲和用到的照片视频。可以备份，也能拿到别的电脑接着做 */
const extOf = (n, f) => (n.match(/\.[a-z0-9]{1,5}$/i) || [f])[0];
/* id 是列表里的哪一个，不给就是手上这个 */
async function saveProject(id = NOW) {
  say('正在打包项目……', 1);
  const P = id === NOW ? await packUp() : await getRec(id);
  if (!P) return;
  const files = [],
    meta = { app: 'lyric-studio', v: 1, state: P.state, song: null, media: [], draft: P.draft },
    add = (path, f) => {
      files.push({ path, blob: f });
      return { name: f.name, type: f.type, path };
    };
  if (P.song) meta.song = add('song/song' + extOf(P.song.name, '.mp3'), P.song);
  if (P.font) meta.font = add(`media/${P.state.own.id}${extOf(P.font.name, '.ttf')}`, P.font);
  for (const id in P.media) meta.media.push({ id, ...add(`media/${id}${extOf(P.media[id].name, '')}`, P.media[id]) });
  if (P.heard) {
    const h = P.heard;
    meta.heard = { file: h.file, dur: h.dur, cut: h.cut || null, T: h.T, langs: h.langs || 'en', path: 'media/heard.bin' };
    files.push({ path: meta.heard.path, blob: h.lp });
  }
  files.unshift({ path: 'project.json', blob: new Blob([JSON.stringify(meta)]) });
  const z = await zipUp(files);
  say(
    `${await saveFile(fileName(' 歌词卡点台项目.zip', P.state), z)}${P.song ? '歌曲、歌词、时间点和照片都在里面。' : '这次没有找到歌曲文件，只存了歌词和时间点。'}`,
    1
  );
}
async function openProject(file) {
  let P, meta, state;
  say('正在打开项目……', 1);
  try {
    P = await unzip(file);
    meta = JSON.parse(await P['project.json'].text());
    if (meta.app !== 'lyric-studio') throw Error('app');
    state = cleanProject(meta.state);
  } catch (e) {
    console.warn(e);
    say('这不是歌词卡点台的项目文件，或者文件已经损坏。当前项目没有改动。', 1);
    return;
  }
  const asFile = m =>
      m && typeof m.path === 'string' && P[m.path]
        ? new File([P[m.path]], String(m.name || '文件').slice(0, 200), { type: String(m.type || '') })
        : null,
    media = {};
  let lost = 0;
  for (const m of Array.isArray(meta.media) ? meta.media : []) {
    const f = asFile(m);
    if (f && /^m\w{4,30}$/.test(m.id)) media[m.id] = f;
    else lost++;
  }
  /* 听歌的结果：长度对得上才用 */
  const h = meta.heard,
    lp = h && P['media/heard.bin'],
    langs = (h && h.langs) || 'en',
    V = { en: 1025, zh: 1000, 'zh+en': 2025 }[langs],
    good = lp && V && Number.isInteger(h.T) && h.T > 0 && lp.size === h.T * V && typeof h.dur === 'number',
    r = await unpackTo({
      state,
      song: asFile(meta.song),
      font: asFile(meta.font),
      media,
      draft: typeof meta.draft === 'string' ? meta.draft.slice(0, 2e5) : '',
      heard: good ? { file: String(h.file), dur: h.dur, cut: h.cut || null, T: h.T, langs, lp } : null
    });
  if (!r) return;
  lost += r.lost;
  say(
    r.ok
      ? '项目打开了，可以接着做。' + (lost ? `有 ${lost} 个照片或视频没有读出来。` : '')
      : '歌词和时间点都在，但项目里没有能用的歌曲，请重新选一下歌曲。',
    1
  );
}
