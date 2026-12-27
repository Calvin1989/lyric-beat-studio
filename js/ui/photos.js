/* “背景”里的“我的素材”：自己的照片和视频。一段可以放好几张，在这里排顺序、加、删 */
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
/* 这一句不用照片了 */
const noMedia = x => {
  for (const k of ['bg', 'bgs', 'bgt', 'bgy', 'foc', 'pan', 'vin', 'dim', 'blur']) delete x[k];
};
/* 一个一个读进来，读不出来的跳过 */
async function takeAll(fs) {
  const ids = [];
  for (const f of fs) {
    const id = await takeMedia(f);
    if (id) ids.push(id);
  }
  return ids;
}
/* 按照片记的东西（视频起点 vin、构图 foc）换一份，空了就不留。fn 收到现在的，返回新的 [编号, 值] */
function keepOf(x, k, fn) {
  const E = fn(x[k] || {});
  if (E.length) x[k] = Object.fromEntries(E);
  else delete x[k];
}
const setOf = (x, k, id, v) => keepOf(x, k, m => Object.entries({ ...m, [id]: v }).filter(e => e[1]));
/* 第一张是这一段的主图，其余的跟着拍子轮流出来 */
function giveMedia(x, ids) {
  x.bg = ids[0];
  if (ids.length > 1) x.bgs = ids.slice(1);
  else delete x.bgs;
  /* 换掉了的，记着的起点和构图也不要了 */
  for (const k of ['vin', 'foc']) keepOf(x, k, m => Object.entries(m).filter(([id]) => ids.includes(id)));
}
fillSelect('pan', PANS, [['', '自动']]);
$('pan').onchange = e => {
  const v = e.target.value;
  applyTo(x => {
    if (v) x.pan = v;
    else delete x.pan;
  });
};
$('bgOne').onclick = () => $('fBg1').click();
$('bgAll').onclick = () => $('fBg').click();
$('bgDel').onclick = () => applyTo(noMedia);
onFiles('fBg1', async fs => {
  const L = target(),
    ids = await takeAll(fs);
  if (!ids.length) return;
  melt();
  for (const x of L) giveMedia(x, ids);
  after();
  tidyMedia();
  showOff();
});
onFiles('fBg', spreadMedia);
/* 一批照片和视频，分给整首歌的每一段 */
async function spreadMedia(fs) {
  say(`正在读取 ${fs.length} 个文件……`);
  const song = whole, ids = await takeAll(fs);
  if (!ids.length || song !== whole || !S.lines.length) return;
  const G = [];
  for (const n of [...new Set(S.lines.map(x => x.sec))]) {
    const L = S.lines.filter(x => x.sec === n),
      K = new Set(L.map(x => keyOf(x.text))),
      q = G.find(q => sameSec(K, q.K));
    if (q) q.L.push(...L);
    else G.push({ K, L: [...L] });
  }
  G.forEach((q, i) => {
    /* 照片比段落多，就多分几张给每一段 */
    const mine = ids.filter((_, k) => k % G.length === i);
    for (const x of q.L) {
      delete x.bgt;
      giveMedia(x, mine.length ? mine : [ids[i % ids.length]]);
    }
  });
  after();
  tidyMedia();
  say(
    `${ids.length} 个文件已经分给 ${G.length} 组段落。${S.plain ? '想自己定哪一段放哪张，点“细调”，再点“背景”。' : '想换某一段，点那一段的小图。'}`
  );
}
/* 压暗、模糊：每段各调各的，没调过的跟着整首 */
const SOFT = ['dim', 'blur'];
for (const k of SOFT) {
  $(k).oninput = e => {
    for (const x of target()) x[k] = +e.target.value;
    paint();
  };
  $(k).onchange = () => after();
}
$('softAll').onclick = () => {
  for (const k of SOFT) {
    S[k] = +$(k).value;
    for (const x of S.lines) delete x[k];
  }
  after();
};

/* 和现在这一句用着同一组照片的句子，一起改 */
const here_ = () => S.lines[hereI()],
  idsNow = () => (here_() ? allIds(here_()) : []),
  sameSet = (x = here_()) => S.lines.filter(q => q.sec === x.sec && q.bg && allIds(q).join() === allIds(x).join());
function setIds(ids) {
  const L = sameSet();
  melt();
  for (const x of L)
    if (ids.length) giveMedia(x, ids);
    else noMedia(x);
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
$('cutAdd').onclick = () => {
  const m = addCut(now());
  if (m) say(m);
};
$('cutAuto').onclick = () => {
  const s = show.find(q => q.i === hereI());
  if (s) setSwaps(s, null);
  after();
};
$('bgMore').onclick = () => $('fBg2').click();
onFiles('fBg2', async fs => {
  const ids = idsNow(),
    more = await takeAll(fs);
  if (more.length) setIds([...ids, ...more]);
});
/* 歌曲文件本身是视频时，可以把它的画面当背景 */
$('bgFilm').onclick = () => {
  melt();
  for (const x of S.lines) {
    noMedia(x);
    Object.assign(x, FILM_BG());
  }
  after();
  showOff();
};
$('bgNone').onclick = () => {
  melt();
  for (const x of S.lines) noMedia(x);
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
  fillRange(r);
  /* 撤销、换段以后，滑块跟着变 */
  d.sync = () => {
    r.value = vinOf(here_(), m);
    say_(+r.value);
  };
  r.setAttribute('aria-label', '视频从第几秒放起');
  r.oninput = () => {
    const v = +r.value;
    for (const x of sameSet()) setOf(x, 'vin', m.id, v);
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
  if (!sideOn('photo') || !show.length) return;
  const x = here_(),
    ids = idsNow();
  $('bgFilm').hidden = !(S.film && MEDIA[S.film]) || S.lines.every(y => y.bg === S.film);
  $('bgNone').hidden = !S.lines.some(y => y.bg);
  $('picT').textContent = x ? `第 ${secNo(x)} 段` : '';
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
    $('vinL').replaceChildren(
      ...ids.filter(id => id !== S.film && MEDIA[id] && MEDIA[id].v && MEDIA[id].v.duration > 1).map(id => vinRow(MEDIA[id]))
    );
  }
  const own = !!x.bgt;
  $('phN').textContent =
    ids.length > 1
      ? `这一段有 ${ids.length} 张，${own ? '在你定的地方换' : '跟着拍子换'}。拖动可以换顺序；在时间轴的“画面”那一行，拖两张中间的线改在哪里换。`
      : '再加几张，会跟着拍子换。';
  $('cutF').hidden = ids.length < 2;
  $('cutAuto').hidden = !own;
  $('pan').value = x.pan || '';
  $('focN').hidden = !still_(show.find(q => q.i === hereI()));
  for (const k of SOFT) $(k).value = x[k] ?? S[k];
  $('softAll').hidden = !S.lines.some(y => SOFT.some(k => y[k] != null));
}
bus.on('step side edited select line look', photoForm);
