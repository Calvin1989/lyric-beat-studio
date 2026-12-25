/* “放照片”的面板：自己的照片和视频。一段可以放好几张，在这里排顺序、加、删 */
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
/* 第一张是这一段的主图，其余的跟着拍子轮流出来 */
function giveMedia(x, ids) {
  x.bg = ids[0];
  if (ids.length > 1) x.bgs = ids.slice(1);
  else delete x.bgs;
  /* 换掉了的视频，记着的起点也不要了 */
  const V = Object.entries(x.vin || {}).filter(([k]) => ids.includes(k));
  if (V.length) x.vin = Object.fromEntries(V);
  else delete x.vin;
}
$('pan').innerHTML =
  '<option value="">自动</option>' +
  Object.entries(PANS)
    .map(([k, p]) => `<option value="${k}">${p.n}</option>`)
    .join('');
$('pan').onchange = e => {
  const v = e.target.value;
  applyTo(x => {
    if (v) x.pan = v;
    else delete x.pan;
  });
};
$('bgOne').onclick = () => $('fBg1').click();
$('bgAll').onclick = () => $('fBg').click();
$('bgDel').onclick = () =>
  applyTo(x => {
    delete x.bg;
    delete x.bgs;
    delete x.bgy;
    delete x.vin;
  });
$('bgy').onchange = e => {
  const v = e.target.value;
  for (const x of target())
    if (v) x.bgy = v;
    else delete x.bgy;
  after();
};
$('fBg1').onchange = async e => {
  const fs = [...e.target.files];
  e.target.value = '';
  const L = target(),
    ids = [];
  for (const f of fs) {
    const id = await takeMedia(f);
    if (id) ids.push(id);
  }
  if (!ids.length) return;
  melt();
  for (const x of L) giveMedia(x, ids);
  after();
  tidyMedia();
  showOff();
};
$('fBg').onchange = e => {
  const fs = [...e.target.files];
  e.target.value = '';
  if (fs.length) spreadMedia(fs);
};
/* 一批照片和视频，分给整首歌的每一段 */
async function spreadMedia(fs) {
  say(`正在读取 ${fs.length} 个文件……`);
  const ids = [];
  for (const f of fs) {
    const id = await takeMedia(f);
    if (id) ids.push(id);
  }
  if (!ids.length) return;
  const G = [];
  for (const n of [...new Set(S.lines.map(x => x.sec))]) {
    const L = S.lines.filter(x => x.sec === n),
      K = new Set(L.map(x => keyOf(x.text))),
      q = G.find(q => {
        const c = [...K].filter(k => q.K.has(k)).length;
        return c >= 2 && c >= Math.min(K.size, q.K.size) * 0.5;
      });
    if (q) q.L.push(...L);
    else G.push({ K, L: [...L] });
  }
  G.forEach((q, i) => {
    /* 照片比段落多，就多分几张给每一段 */
    const mine = ids.filter((_, k) => k % G.length === i);
    for (const x of q.L) giveMedia(x, mine.length ? mine : [ids[i % ids.length]]);
  });
  after();
  tidyMedia();
  say(`${ids.length} 个文件已经分给 ${G.length} 组段落。想换某一段，点那一段的小图。`);
}
$('dim').oninput = e => {
  S.dim = +e.target.value;
  paint();
};
$('dim').onchange = () => commit();

/* 和现在这一句用着同一组照片的句子，一起改 */
const here_ = () => S.lines[hereI()],
  idsNow = () => (here_() && here_().bg ? [here_().bg, ...(here_().bgs || [])] : []),
  sameSet = () => {
    const k = idsNow().join();
    return target().filter(x => x.bg && [x.bg, ...(x.bgs || [])].join() === k);
  };
function setIds(ids) {
  const L = sameSet();
  melt();
  for (const x of L)
    if (ids.length) giveMedia(x, ids);
    else for (const k of ['bg', 'bgs', 'bgy', 'pan', 'vin']) delete x[k];
  after();
  tidyMedia();
}
const moveId = (a, b) => {
  const ids = idsNow();
  if (b < 0 || b >= ids.length || a === b) return;
  ids.splice(b, 0, ids.splice(a, 1)[0]);
  setIds(ids);
};
function photoCard(id, i, n) {
  const m = MEDIA[id],
    d = mk('div', 'ph'),
    c = mk('canvas'),
    x = mk('button', 'quiet');
  c.width = 128;
  c.height = 96;
  if (m) {
    const k = Math.max(128 / m.w, 96 / m.h),
      q = c.getContext('2d');
    q.drawImage(pic(m), (128 - m.w * k) / 2, (96 - m.h * k) / 2, m.w * k, m.h * k);
  }
  d.title = id === S.film ? '歌曲自带的画面' : m ? m.name : '这个文件不在了，请重新选择';
  d.tabIndex = 0;
  d.setAttribute('role', 'listitem');
  d.setAttribute('aria-label', `第 ${i + 1} 张，${d.title}。按左右方向键换顺序，按 Delete 或退格去掉`);
  if (m && m.v) d.append(mk('b', '', '视频'));
  if (!m) d.append(mk('b', '', '找不到'));
  setIcon(x, 'del', '去掉这一张');
  x.onclick = () => setIds(idsNow().filter((_, k) => k !== i));
  d.onkeydown = e => {
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1 }[e.key];
    if (e.key === 'Delete' || e.key === 'Backspace') x.onclick();
    else if (to == null) return;
    else moveId(i, to);
    e.preventDefault();
    e.stopPropagation();
    const L = $('phL').children;
    L[clamp(to ?? i, 0, L.length - 1)]?.focus();
  };
  d.draggable = n > 1;
  d.ondragstart = e => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/x-photo', i);
  };
  d.ondragover = e => {
    if (![...e.dataTransfer.types].includes('text/x-photo')) return;
    e.preventDefault();
    e.stopPropagation();
    d.classList.add('to');
  };
  d.ondragleave = () => d.classList.remove('to');
  d.ondrop = e => {
    const from = e.dataTransfer.getData('text/x-photo');
    if (from === '') return;
    e.preventDefault();
    e.stopPropagation();
    moveId(+from, i);
  };
  d.prepend(c);
  d.append(x);
  return d;
}
$('bgMore').onclick = () => $('fBg2').click();
$('fBg2').onchange = async e => {
  const fs = [...e.target.files],
    ids = idsNow();
  e.target.value = '';
  for (const f of fs) {
    const id = await takeMedia(f);
    if (id) ids.push(id);
  }
  if (ids.length > idsNow().length) setIds(ids);
};
/* 歌曲文件本身是视频时，可以把它的画面当背景 */
$('bgFilm').onclick = () => {
  melt();
  for (const x of S.lines) {
    delete x.bgs;
    delete x.vin;
    Object.assign(x, FILM_BG());
  }
  after();
  showOff();
};
$('bgNone').onclick = () => {
  melt();
  for (const x of S.lines) for (const k of ['bg', 'bgs', 'bgy', 'pan', 'vin']) delete x[k];
  after();
  tidyMedia();
};
/* 每段视频从第几秒放起。拖的时候画面停在那一刻，松手才记一步 */
function vinRow(m) {
  const d = mk('label', 'f'),
    t = mk('span'),
    r = mk('input'),
    top_ = Math.max(0, m.v.duration - 0.5),
    say_ = v => (t.textContent = `“${m.name}”从 ${fmt(v)}.${Math.floor((v % 1) * 10)} 放起，全长 ${fmt(m.v.duration)}`);
  t.className = 'vn';
  r.type = 'range';
  r.min = 0;
  r.max = top_.toFixed(1);
  r.step = 0.1;
  /* 撤销、换段以后，滑块跟着变 */
  d.sync = () => {
    r.value = vinOf(here_(), m);
    say_(+r.value);
  };
  r.setAttribute('aria-label', '视频从第几秒放起');
  r.oninput = () => {
    const v = +r.value;
    for (const x of sameSet()) {
      const o = { ...(x.vin || {}) };
      if (v) o[m.id] = v;
      else delete o[m.id];
      if (Object.keys(o).length) x.vin = o;
      else delete x.vin;
    }
    say_(v);
    if (playing) stop();
    /* 停到这段视频刚出来的那一刻，看到的就是起点 */
    const s = show.find(q => q.i === hereI());
    for (let q = s ? s.s0 + 0.02 : 1; s && q < s.s1; q += 0.1)
      if (mediaOf(lineAt(q) || s, q) === m) {
        cue(q);
        break;
      }
    paint();
  };
  r.onchange = () => after();
  d.append(t, r);
  d.sync();
  return d;
}
let phKey = '',
  vinKey = '';
function photoForm() {
  if (page !== 'photo' || !show.length) return;
  const x = here_(),
    ids = idsNow();
  $('bgFilm').hidden = !(S.film && MEDIA[S.film]) || S.lines.every(y => y.bg === S.film);
  $('bgNone').hidden = !S.lines.some(y => y.bg);
  $('picT').textContent = x ? `第 ${[...new Set(S.lines.map(q => q.sec))].indexOf(x.sec) + 1} 段` : '';
  $('bgOne').hidden = ids.length > 0;
  $('photoF').hidden = !ids.length;
  if (!ids.length) return;
  const k = ids.map(id => id + !!MEDIA[id]).join();
  if (k !== phKey || !$('phL').firstChild) {
    phKey = k;
    $('phL').replaceChildren(...ids.map((id, i) => photoCard(id, i, ids.length)));
  }
  /* 视频没换就只更新数字，不重画，手里拖着的滑块才不会断 */
  if (vinKey === k) for (const d of $('vinL').children) d.sync();
  else {
    vinKey = k;
    $('vinL').replaceChildren(...ids.filter(id => id !== S.film && MEDIA[id] && MEDIA[id].v && MEDIA[id].v.duration > 1).map(id => vinRow(MEDIA[id])));
  }
  $('phN').textContent = ids.length > 1 ? `这一段有 ${ids.length} 张，跟着拍子换。拖动可以换顺序。` : '再加几张，会跟着拍子换。';
  $('pan').value = x.pan || '';
  $('bgy').value = x.bgy || '';
  $('dim').value = S.dim ?? 0.45;
}
bus.on('step edited select line look', photoForm);
