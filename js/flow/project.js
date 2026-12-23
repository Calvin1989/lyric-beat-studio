/* 项目文件：一个普通的 zip，里面有 project.json、歌曲和用到的照片视频。存成文件后可以备份，也能拿到别的电脑接着做 */
const CRC = (() => {
  const T = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    T[n] = c;
  }
  return u => {
    let c = -1;
    for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  };
})();
async function zipUp(files) {
  const te = new TextEncoder(),
    parts = [],
    dir = [];
  let at = 0;
  for (const { path, blob } of files) {
    const n = te.encode(path),
      u = new Uint8Array(await blob.arrayBuffer()),
      c = CRC(u),
      h = new DataView(new ArrayBuffer(30)),
      d = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x800, true);
    h.setUint16(12, 33, true);
    h.setUint32(14, c, true);
    h.setUint32(18, u.length, true);
    h.setUint32(22, u.length, true);
    h.setUint16(26, n.length, true);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x800, true);
    d.setUint16(14, 33, true);
    d.setUint32(16, c, true);
    d.setUint32(20, u.length, true);
    d.setUint32(24, u.length, true);
    d.setUint16(28, n.length, true);
    d.setUint32(42, at, true);
    parts.push(h.buffer, n, blob);
    dir.push(d.buffer, n);
    at += 30 + n.length + u.length;
  }
  const size = dir.reduce((a, x) => a + x.byteLength, 0),
    e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, size, true);
  e.setUint32(16, at, true);
  return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
}
async function unzip(file) {
  const buf_ = await file.arrayBuffer(),
    v = new DataView(buf_),
    td = new TextDecoder(),
    out_ = {};
  let e = buf_.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('zip');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i--;) {
    if (v.getUint32(p, true) !== 0x02014b50) throw Error('zip');
    const how = v.getUint16(p + 10, true),
      z = v.getUint32(p + 20, true),
      nl = v.getUint16(p + 28, true),
      name = td.decode(new Uint8Array(buf_, p + 46, nl)),
      h = v.getUint32(p + 42, true),
      at = h + 30 + v.getUint16(h + 26, true) + v.getUint16(h + 28, true);
    let b = new Blob([new Uint8Array(buf_, at, z)]);
    if (how === 8) b = await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    else if (how) throw Error('zip');
    out_[name.replace(/^.*?(project\.json|song\/|media\/)/, '$1')] = b;
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out_;
}
/* 文件可能被改过或来自别人，只取认识的内容，并检查类型和范围 */
function cleanProject(d) {
  if (d && Array.isArray(d.lines)) d = oldLook(d);
  if (!d || !Array.isArray(d.lines)) throw Error('project');
  const B = blank(),
    str = (v, n = 400) => (typeof v === 'string' ? v.slice(0, n) : ''),
    num = (v, a, b, f = null) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : f),
    idx = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : null),
    id = v => (typeof v === 'string' && /^m[\w]{4,30}$/.test(v) ? v : undefined),
    R = { ...B };
  R.text = str(d.text, 2e5);
  R.ttl = str(d.ttl, 120);
  R.sub = str(d.sub, 160);
  R.endt = typeof d.endt === 'string' ? str(d.endt, 60) : R.endt;
  R.card = Object.hasOwn(CARDS, d.card || '') ? d.card : B.card;
  R.gap = d.gap === 'off' || Object.hasOwn(ARTS, d.gap || '') ? d.gap : '';
  R.file = str(d.file, 300);
  R.style = 'auto';
  R.ratio = Object.hasOwn(SIZES, d.ratio || '') ? d.ratio : 'h';
  R.safe = Object.hasOwn(SAFE, d.safe || '') ? d.safe : '';
  R.trOn = d.trOn !== false;
  R.trS = num(d.trS, 0.6, 1.8, 1);
  R.own = d.own && id(d.own.id) ? { id: d.own.id, n: str(d.own.n, 60) || '自己的字体' } : null;
  R.film = id(d.film) || '';
  for (const k of ['snap', 'ripple', 'preview', 'icons', 'moves', 'baked', 'ear', 'blend', 'burst'])
    if (typeof d[k] === 'boolean') R[k] = d[k];
  R.off = num(d.off, -1, 1, 0);
  R.seed = num(d.seed, 0, 1e6, 0);
  R.fseed = num(d.fseed, 0, 1e6, 0);
  R.dim = num(d.dim, 0, 0.85, 0.45);
  R.bpm = num(d.bpm, 40, 220);
  R.shift = d.shift ? 1 : 0;
  R.theme = THEMES.some(t => t.id === d.theme) ? d.theme : '';
  R.font = idx(d.font, F.length);
  R.zh = idx(d.zh, ZH.length) || 0;
  R.boost = ['off', 'soft', 'mid', 'hard'].includes(d.boost) ? d.boost : 'mid';
  R.cut = Object.hasOwn(CUTS, d.cut || '') ? d.cut : '';
  R.voice = Object.hasOwn(VOICE, d.voice || '') ? d.voice : 'soft';
  R.seal = str(d.seal, 8);
  if (d.clip && num(d.clip.a, 0, 1e5) != null && num(d.clip.b, 0, 1e5) > d.clip.a) R.clip = { a: d.clip.a, b: d.clip.b };
  if (Array.isArray(d.who))
    R.who = B.who.map((w, i) => ({ n: str(d.who[i]?.n, 20) || w.n, c: /^#[0-9a-f]{6}$/i.test(d.who[i]?.c) ? d.who[i].c : w.c }));
  const pos_ = p => {
    const o = {};
    for (const r in SIZES)
      if (p && p[r]) o[r] = { x: num(p[r].x, -1, 1, 0), y: num(p[r].y, -1, 1, 0), s: num(p[r].s, 0.3, 2.5, 1) };
    return Object.keys(o).length ? o : undefined;
  };
  R.lines = d.lines
    .slice(0, 3000)
    .filter(x => x && typeof x.text === 'string' && x.text.trim())
    .map(x => {
      const o = { text: str(x.text), tr: str(x.tr), sec: num(x.sec, 0, 1e5, 0), t: num(x.t, -2, 1e5) },
        n = toks(o.text).length;
      if (Array.isArray(x.wt) && x.wt.length === n && x.wt.every(t => num(t, -2, 1e5) != null)) o.wt = x.wt.slice();
      for (const k of ['e', 'end']) if (num(x[k], 0, 1e5) != null) o[k] = x[k];
      for (const k of ['cho', 'fix', 'weak']) if (typeof x[k] === 'boolean') o[k] = x[k];
      for (const k of ['pick', 'style']) if (idx(x[k], SCENES.length) != null) o[k] = x[k];
      if (x.ai === '' || (typeof x.ai === 'string' && Object.hasOwn(ICON, x.ai))) o.ai = x.ai;
      if (x.icon === 'none' || (typeof x.icon === 'string' && Object.hasOwn(ICON, x.icon))) o.icon = x.icon;
      if (x.pin && typeof x.pin === 'object') {
        o.pin = {};
        for (const k in x.pin) if (+k < n) o.pin[+k] = 1;
      }
      for (const [k, T] of [
        ['mo', MOTIONS],
        ['lk', LOOKS],
        ['ly', LAYOUTS]
      ])
        if (typeof x[k] === 'string' && Object.hasOwn(T, x[k])) o[k] = x[k];
      for (const k of ['fx', 'cb']) if (comboOf(x[k])) o[k] = x[k];
      if (id(x.bg)) {
        o.bg = x.bg;
        if (['top', 'mid', 'low'].includes(x.bgy)) o.bgy = x.bgy;
        if (Array.isArray(x.bgs)) o.bgs = x.bgs.filter(id).slice(0, 40);
        if (Object.hasOwn(PANS, x.pan || '')) o.pan = x.pan;
      }
      if (idx(x.who, 3) != null) o.who = x.who;
      if (x.pos) o.pos = pos_(x.pos);
      if (x.em && typeof x.em === 'object') {
        o.em = {};
        for (const k in x.em) if (+k < n && ['big', 'line', 'glow', 'box'].includes(x.em[k])) o.em[+k] = x.em[k];
      }
      return o;
    });
  return R;
}
const extOf = (n, f) => (n.match(/\.[a-z0-9]{1,5}$/i) || [f])[0];
async function saveProject() {
  if (S.demo || (!buf && !S.lines.length)) {
    say('还没有可以保存的项目。');
    return;
  }
  say('正在打包项目……', 1);
  const files = [],
    meta = { app: 'lyric-studio', v: 1, state: S, song: null, media: [] },
    song = await keptFile('song');
  if (song) {
    meta.song = { name: song.name, type: song.type, path: 'song/song' + extOf(song.name, '.mp3') };
    files.push({ path: meta.song.path, blob: song });
  }
  if (S.own) {
    const f = await keptFile(S.own.id);
    if (f) {
      meta.font = { name: f.name, type: f.type, path: `media/${S.own.id}${extOf(f.name, '.ttf')}` };
      files.push({ path: meta.font.path, blob: f });
    }
  }
  for (const id of mediaIds()) {
    if (id === S.film) continue; /* 就是歌曲文件，不用存两份 */
    const f = await keptFile(id);
    if (f) {
      const path = `media/${id}${extOf(f.name, '')}`;
      meta.media.push({ id, name: f.name, type: f.type, path });
      files.push({ path, blob: f });
    }
  }
  const h = await keptFile('heard');
  if (h && h.file === S.file) {
    meta.heard = { file: h.file, dur: h.dur, T: h.T, langs: h.langs || 'en', path: 'media/heard.bin' };
    files.push({ path: meta.heard.path, blob: h.lp });
  }
  files.unshift({ path: 'project.json', blob: new Blob([JSON.stringify(meta)]) });
  const z = await zipUp(files);
  say(
    `${await saveFile(fileName(' 歌词卡点台项目.zip'), z)}${song ? '歌曲、歌词、时间点和照片都在里面。' : '这次没有找到歌曲文件，只存了歌词和时间点。'}`,
    1
  );
}
async function openProject(file) {
  let P, meta, st;
  say('正在打开项目……', 1);
  try {
    P = await unzip(file);
    meta = JSON.parse(await P['project.json'].text());
    if (meta.app !== 'lyric-studio') throw Error('app');
    st = cleanProject(meta.state);
  } catch (e) {
    console.warn(e);
    say('这不是歌词卡点台的项目文件，或者文件已经损坏。当前项目没有改动。', 1);
    return;
  }
  const asFile = m =>
      m && typeof m.path === 'string' && P[m.path]
        ? new File([P[m.path]], String(m.name || '文件').slice(0, 200), { type: String(m.type || '') })
        : null,
    song = asFile(meta.song);
  let b = null;
  if (song)
    try {
      b = await AC().decodeAudioData(await song.arrayBuffer());
    } catch (e) {}
  fresh();
  setState(st);
  await dropKept();
  let lost = 0;
  const own = S.own && asFile(meta.font);
  if (own) {
    await keepFile(S.own.id, own);
    await putFont(S.own.id, own).catch(() => {});
  }
  if (S.film && song) await addMedia(S.film, song).catch(() => lost++);
  for (const m of Array.isArray(meta.media) ? meta.media : []) {
    const f = asFile(m);
    if (!f || !/^m\w{4,30}$/.test(m.id)) {
      lost++;
      continue;
    }
    try {
      await addMedia(m.id, f);
      await keepFile(m.id, f);
    } catch (e) {
      lost++;
    }
  }
  if (song && b) {
    await keepFile('song', song);
    if (!S.file) S.file = song.name;
    if (!(await useBuffer(b))) return;
    if (!S.baked && S.lines.some(x => x.t != null)) settle(false);
  }
  const h = meta.heard,
    hb = h && P['media/heard.bin'],
    hl = (h && h.langs) || 'en',
    V = { en: 1025, zh: 1000, 'zh+en': 2025 }[hl];
  if (hb && V && Number.isInteger(h.T) && h.T > 0 && hb.size === h.T * V && typeof h.dur === 'number')
    await keepFile('heard', { file: String(h.file), dur: h.dur, T: h.T, langs: hl, lp: hb });
  forgetSteps();
  keepLook();
  refresh();
  commit();
  bus.emit('opened');
  bus.emit('words');
  say(
    b
      ? '项目打开了，可以接着做。' + (lost ? `有 ${lost} 个照片或视频没有读出来。` : '')
      : '歌词和时间点都在，但项目里没有能用的歌曲，请重新选一下歌曲。',
    1
  );
}
