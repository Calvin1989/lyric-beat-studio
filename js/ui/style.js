/* 第 3 步：选样子。先选改哪里（整首、这一段、这一句），再点想要的，马上放给你看 */
let scope = 'all',
  ltab = 'fx',
  emAt = -1;
const setScope = v => (scope = v);
const hereI = () => {
  const x = playing || sel < 0 ? lineAt(now()) || show[0] : show.find(s => s.i === sel);
  return x ? x.i : 0;
};
const target = () => {
  const c = S.lines[hereI()];
  return !c ? [] : scope === 'all' ? S.lines : scope === 'sec' ? S.lines.filter(x => x.sec === c.sec) : [c];
};
const same_ = k => {
  const L = target(),
    v = L[0] && (L[0][k] ?? null);
  return L.every(x => (x[k] ?? null) === v) ? v : undefined;
};
/* 换完花样，把这一句放一遍 */
const showOff = () => {
  if (playing || busy) return;
  const s = show.find(q => q.i === hereI());
  if (s) start(Math.max(0, s.t - 0.25), Math.min(dur, s.end), s.t + 0.001);
};
const applyTo = fn => {
  if (playing && scope !== 'all') setSel(hereI());
  melt();
  for (const x of target()) fn(x);
  after();
  showOff();
};
for (const b of $('scope').children)
  b.onclick = () => {
    scope = b.dataset.v;
    if (scope !== 'all' && sel < 0) setSel(hereI());
    styleForm();
  };
for (const b of $('ltabs').children)
  b.onclick = () => {
    if (ltab === b.dataset.t) return;
    const L = [...$('ltabs').children],
      way = L.indexOf(b) > L.findIndex(q => q.dataset.t === ltab) ? 1 : -1;
    ltab = b.dataset.t;
    styleForm();
    $('look').scrollTop = 0;
    enter($('p-' + ltab), { x: way * 18, ms: 240 });
  };

/* 会动的小样：用真正的绘制函数画，看到什么就是什么。只画露出来的；放歌时停下，不拖慢预览 */
const tiles = new Map(),
  seen_ = new IntersectionObserver(
    E => {
      for (const e of E) {
        const T = tiles.get(e.target);
        if (T) T.on = e.isIntersecting;
      }
    },
    { root: $('look'), rootMargin: '60px' }
  );
function tile(parent, id, name, draw, pick_) {
  const b = mk('button', 'tile'),
    c = mk('canvas');
  c.width = 288;
  c.height = 162;
  b.dataset.v = id;
  b.append(c, mk('span', '', name));
  b.onclick = pick_;
  parent.append(b);
  tiles.set(b, { c, draw, on: false, key: null, n: tiles.size });
  seen_.observe(b);
  return b;
}
/* 小样里的字用现在这句歌词的头几个词 */
let sampleKey = '',
  sampleW = [];
function sample() {
  const x = S.lines[hereI()],
    T = x ? toks(x.text) : [],
    c = x && isC(x.text),
    k = x ? x.text : '';
  if (k !== sampleKey || !sampleW.length) {
    sampleKey = k;
    let n = 0;
    const W = [];
    for (const w of T.length ? T : toks('Sing it loud')) {
      n += w.w.length;
      if (W.length && (n > (c ? 6 : 15) || W.length >= (c ? 6 : 4))) break;
      W.push(w);
    }
    sampleW = W.map((w, i) => ({ w: w.w, sp: w.sp, t: 0.15 + i * Math.min(0.36, 1.3 / W.length) }));
  }
  return sampleW;
}
const BGS = ['#26324f', '#4a2440', '#1f4440', '#543026', '#2c2a55', '#30303a'],
  CS = [
    ['#fff3df', '#ff8a5c'],
    ['#ffe3ec', '#ffcf5c'],
    ['#e9fff6', '#ff9d8a'],
    ['#fff0d6', '#f7b84b'],
    ['#eeeaff', '#6fd8d0'],
    ['#ffffff', '#ff6f8f']
  ];
let tileNo = 0;
function textTile(fx, n) {
  const a = n % BGS.length;
  return t => {
    const W = cv.width,
      H = cv.height,
      w = sample();
    g.fillStyle = BGS[a];
    g.fillRect(0, 0, W, H);
    lyric({ i: -100 - n, n: 0, tr: '', end: 2.9, W: w, fx }, t, pen.beat, {
      id: 'S' + n + sampleKey,
      k: n % 4 === 3 ? 6 : n % 3,
      y: H / 2,
      mw: W * 0.88,
      mh: H * 0.78,
      max: H * 0.5,
      lh: 1.02,
      kind: 'rise',
      col: CS[a][0],
      ic: { a: CS[a][1], b: '#fff', c: '#000' }
    });
  };
}
/* 背景里有些花纹是按成片大小画的，所以先画成原大再缩小 */
const full_ = mk('canvas');
full_.width = 1920;
full_.height = 1080;
const sceneTile = k => () => {
  onCanvas(full_, () => {
    g.globalAlpha = 1;
    SCENES[k].draw(
      {
        i: -9 - k,
        n: k,
        tr: '',
        end: 9,
        fx: { cb: 'none' },
        W: [
          { w: 'La', t: 0 },
          { w: 'la', t: 0, sp: true }
        ]
      },
      1,
      pen.beat
    );
  });
  g.drawImage(full_, 0, 0, cv.width, cv.height);
};
/* 每一帧只花几毫秒画小样，轮流来，所以小样再多也不会卡住页面。
   先画过期的（刚露出来，或者换了歌词、配色），有空再让会动的往前走。各个小样错开时间，不会一起变空白 */
let tileAt = 0;
function tileLoop(ms) {
  requestAnimationFrame(tileLoop);
  if (stepNo !== 3 || busy || document.hidden) return;
  sample();
  const L = [...tiles].filter(([b, T]) => T.on && b.offsetParent).map(e => e[1]),
    look = [S.theme, S.font, S.zh].join(),
    keyOf_ = T => (T.still ? look : look + sampleKey),
    moving = !playing && !calm.matches,
    k = ms / 520,
    beat = { i: Math.floor(k), p: Math.exp(-(k % 1) * 0.52 * 7), x: k, d: (k % 1) * 0.52 },
    end = performance.now() + (playing ? 2 : 6),
    draw = T => {
      T.key = keyOf_(T);
      const t = moving ? (ms / 1000 + T.n * 0.43) % 3.3 : 1.9;
      onCanvas(
        T.c,
        () => {
          g.globalAlpha = 1;
          T.draw(Math.min(t, 2.7));
        },
        beat
      );
      T.c.classList.add('ok');
    };
  let big = 0;
  for (const T of L)
    if (T.key !== keyOf_(T)) {
      /* 背景小样画起来重，一帧最多一张 */
      if (performance.now() > end || (T.still && big++)) return;
      draw(T);
    }
  if (!moving) return;
  const M = L.filter(T => !T.still);
  for (let n = 0; n < M.length && performance.now() < end; n++) draw(M[tileAt++ % M.length]);
}
requestAnimationFrame(tileLoop);
bus.on('fonts', () => {
  for (const T of tiles.values()) T.key = null;
});

/* 文字花样 */
for (const c of COMBOS)
  tile($('combos'), c.id, c.n, textTile({ cb: c.id }, tileNo++), () =>
    applyTo(x => {
      x.cb = c.id;
      delete x.mo;
      delete x.lk;
      delete x.ly;
    })
  );
for (const [box_, T, key, base] of [
  ['mos', MOTIONS, 'mo', { cb: 'none' }],
  ['lks', LOOKS, 'lk', { cb: 'none', mo: 'pop' }],
  ['lys', LAYOUTS, 'ly', { cb: 'none', mo: 'pop' }]
]) {
  const none = mk('button', 'tile txt', '跟着整套');
  none.dataset.v = '';
  none.onclick = () =>
    applyTo(x => {
      delete x[key];
    });
  $(box_).append(none);
  for (const id in T)
    tile($(box_), id, T[id].n, textTile({ ...base, [key]: id }, tileNo++), () =>
      applyTo(x => {
        x[key] = id;
      })
    );
}
$('fxAuto').onclick = () =>
  applyTo(x => {
    for (const k of ['cb', 'mo', 'lk', 'ly']) delete x[k];
  });
$('fxDice').onclick = () => {
  melt();
  S.fseed = (S.fseed || 0) + 1;
  for (const x of S.lines)
    if (scope === 'all' || target().includes(x)) for (const k of ['fx', 'cb', 'mo', 'lk', 'ly']) delete x[k];
  build();
  bus.emit('settled');
  after();
  showOff();
  say('换了一批，不喜欢可以再点，也可以撤销。');
};
/* 重点词 */
const EM = { big: '放大', line: '描边', glow: '发光', box: '色块' };
$('ems').innerHTML =
  '<button data-e="">恢复</button>' +
  Object.entries(EM)
    .map(([k, n]) => `<button data-e="${k}">${n}</button>`)
    .join('');
for (const b of $('ems').children)
  b.onclick = () => {
    const x = S.lines[hereI()];
    if (emAt < 0 || !x) return;
    x.em = { ...(x.em || {}) };
    if (b.dataset.e) x.em[emAt] = b.dataset.e;
    else delete x.em[emAt];
    after();
    showOff();
  };
function emForm() {
  const i = hereI(),
    x = S.lines[i],
    s = show.find(q => q.i === i);
  $('emF').hidden = scope !== 'line' || !s;
  if ($('emF').hidden) return;
  if (emAt >= s.W.length) emAt = -1;
  const c = $('wchips');
  c.textContent = '';
  s.W.forEach((w, k) => {
    const b = mk('button', x.em && x.em[k] ? 'em' : '', w.w);
    press(b, k === emAt);
    b.onclick = () => {
      emAt = k === emAt ? -1 : k;
      emForm();
    };
    c.append(b);
  });
  $('ems').hidden = emAt < 0;
  for (const b of $('ems').children) press(b, ((x.em && x.em[emAt]) || '') === b.dataset.e);
}

/* 背景 */
{
  const a = mk('button', 'tile txt wide_', '自动搭配');
  a.dataset.v = '';
  a.onclick = () =>
    applyTo(x => {
      delete x.style;
      delete x.bg;
      delete x.bgs;
      delete x.bgy;
    });
  $('styles').append(a);
}
SCENES.forEach((c, k) => {
  const b = tile($('styles'), k, c.n, sceneTile(k), () =>
      applyTo(x => {
        x.style = k;
        delete x.bg;
        delete x.bgs;
        delete x.bgy;
      })
    ),
    T = tiles.get(b);
  T.still = true;
  T.c.width = 480;
  T.c.height = 270;
});
$('shuffle').onclick = () => {
  melt();
  S.seed = (S.seed || 0) + 1;
  for (const x of S.lines) {
    delete x.pick;
    delete x.style;
  }
  build();
  bus.emit('settled');
  after();
  say('背景换了一批，不喜欢可以再点，也可以撤销。');
};
async function takeMedia(f) {
  const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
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
$('fBg').onchange = async e => {
  const fs = [...e.target.files];
  e.target.value = '';
  if (!fs.length) return;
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
  say(`${ids.length} 个文件已经分给 ${G.length} 组段落。想换某一段，上面选“这一段”再换。`);
};
$('dim').oninput = e => {
  S.dim = +e.target.value;
  paint();
};
$('dim').onchange = () => commit();

/* 颜色和字体 */
$('themes').innerHTML = THEMES.map(
  T =>
    `<button class="tile" data-v="${T.id}"><i class="sw">${(T.ramp || ['#1d2a6d', '#e2452f', '#ff6b35', '#ffcf3f', '#f6e7cf']).map(c => `<u style="background:${c}"></u>`).join('')}</i><span>${T.n}</span></button>`
).join('');
const relook = () => {
  melt();
  cache.clear();
  vcache.clear();
  styleForm();
  paint();
  commit();
  bus.emit('look');
};
for (const b of $('themes').children)
  b.onclick = () => {
    const T = THEMES.find(q => q.id === b.dataset.v);
    S.theme = T.id;
    S.font = T.font;
    relook();
    showOff();
  };
[['', '跟着背景走'], ...FONT_ZH.map((n, i) => [i, n])].forEach(([v, n]) => {
  const b = mk('button', 'tile ft'),
    e = mk('em', '', v === '' ? 'Auto' : 'Lyrics');
  if (v !== '') {
    e.style.fontFamily = F[v].f;
    e.style.fontWeight = F[v].w;
    if (F[v].s) e.style.fontStyle = 'italic';
  }
  b.dataset.v = v;
  b.append(e, mk('span', '', n));
  b.onclick = () => {
    S.font = v === '' ? null : v;
    relook();
    showOff();
  };
  $('fonts').append(b);
});
ZH.forEach((z, i) => {
  const b = mk('button', 'tile ft'),
    e = mk('em', '', '歌词');
  e.style.fontFamily = z.f;
  e.style.fontWeight = z.w;
  b.dataset.v = i;
  b.append(e, mk('span', '', z.n));
  b.onclick = async () => {
    S.zh = i;
    commit();
    await loadFonts();
    relook();
  };
  $('zhs').append(b);
});

/* 更多 */
$('gap').innerHTML =
  '<option value="">自动换着来</option>' +
  Object.entries(ARTS)
    .map(([k, a]) => `<option value="${k}">${a.n}</option>`)
    .join('') +
  '<option value="off">只留背景</option>';
$('gap').onchange = e => {
  S.gap = e.target.value;
  const G = GAPS.filter(q => q.kind !== 'out').sort((a, b) => b.b - b.a - (a.b - a.a))[0];
  if (G && !playing) seek(G.kind === 'intro' ? Math.min(G.b - 1, G.a + 7) : (G.a + G.b) / 2);
  paint();
  commit();
};
$('endt').oninput = e => {
  S.endt = e.target.value;
  cache.clear();
  paint();
};
$('endt').onfocus = () => {
  const G = lastOf(GAPS);
  if (!playing && G && G.kind === 'out') seek(Math.max(G.a + 1.6, G.b - 5));
};
$('endt').onchange = () => {
  bus.emit('words');
  commit();
};
for (const i of ['ttl', 'sub']) {
  $(i).oninput = e => {
    S[i] = e.target.value;
    paint();
  };
  $(i).onfocus = () => {
    if (!playing && show[0] && show[0].t > 0.1) seek(0);
  };
  $(i).onchange = () => {
    bus.emit('words');
    commit();
  };
}
$('card').innerHTML = Object.entries(CARDS)
  .map(([k, n]) => `<option value="${k}">${n}</option>`)
  .join('');
$('card').onchange = e => {
  melt();
  S.card = e.target.value;
  if (!playing) seek(0);
  paint();
  commit();
};
/* 画面特效：改完马上放一段看得出区别的 */
$('cut').innerHTML =
  '<option value="">自动换着来</option>' +
  Object.entries(CUTS)
    .map(([k, c]) => `<option value="${k}">${c.n}</option>`)
    .join('');
const playPart = (a, b) => {
  stop();
  start(Math.max(0, a), Math.min(dur, b), Math.max(0, a));
};
function demoCut() {
  const t = now(),
    A = show.filter((x, i) => i && x.sec !== show[i - 1].sec && (x.st !== show[i - 1].st || S.lines[x.i].bg));
  const x = A.find(q => q.t > t - 1) || A[0];
  if (x) playPart(x.t - 1.6, x.t + 1.8);
}
function demoBurst() {
  const A = show.filter((x, i) => x.cho && x.t === x.s0 && !(i && show[i - 1].cho && show[i - 1].sec === x.sec)),
    x = A.find(q => q.t > now() - 1) || A[0];
  if (x) playPart(x.t - 1.8, x.t + 2.6);
  else say('还没有副歌。在“副歌和分段”里勾上“现在这一段是副歌”就会有。');
}
for (const [k, how] of [
  ['blend', () => showOff()],
  ['burst', demoBurst]
])
  $(k).onchange = e => {
    melt();
    S[k] = e.target.checked;
    after();
    bus.emit('look');
    how();
  };
for (const [k, how] of [
  ['cut', demoCut],
  ['voice', () => showOff()]
])
  $(k).onchange = e => {
    S[k] = e.target.value;
    after();
    how();
  };
$('seal').oninput = e => {
  S.seal = e.target.value;
  paint();
};
$('seal').onchange = () => commit();
$('boost').onchange = e => {
  S.boost = e.target.value;
  paint();
  commit();
};
$('cho').onchange = e => {
  const c = S.lines[hereI()].sec;
  for (const x of S.lines) if (x.sec === c) x.cho = e.target.checked;
  after();
};
$('brk').onchange = e => {
  setSel(hereI());
  setBreak(e.target.checked);
  after();
};
for (const k of ['icons', 'moves'])
  $(k).onchange = e => {
    S[k] = e.target.checked;
    after();
  };
$('lic').innerHTML =
  '<option value=""></option><option value="none">不要图案</option>' +
  Object.entries(ICON_ZH)
    .map(([k, n]) => `<option value="${k}">${n}</option>`)
    .join('');
$('lic').onchange = e => {
  const x = S.lines[hereI()];
  if (e.target.value) x.icon = e.target.value;
  else delete x.icon;
  after();
  showOff();
};
$('bpm').onchange = e => {
  const v = +e.target.value;
  if (v < 40 || v > 220) {
    styleForm();
    return;
  }
  S.bpm = v;
  S.shift = 0;
  applyBeats();
  paint();
  commit();
};
$('shift').onclick = () => {
  S.shift = S.shift ? 0 : 1;
  applyBeats();
  paint();
  commit();
};
/* 对唱：给一句分配是谁唱的 */
function setWho(i, next) {
  const x = S.lines[hereI()];
  if (!x) return;
  if (i == null) delete x.who;
  else x.who = i;
  after();
  if (next && sel >= 0 && sel < S.lines.length - 1) select(sel + 1);
}
function whoForm() {
  const x = S.lines[hereI()] || {},
    w = $('whoF');
  w.textContent = '';
  [['不分色', null], ...S.who.map((q, i) => [q.n, i])].forEach(([n, i]) => {
    const b = mk('button');
    if (i != null) {
      const d = mk('i');
      d.style.background = S.who[i].c;
      b.append(d);
    }
    b.append(n);
    press(b, (x.who ?? null) === i);
    b.onclick = () => setWho(i);
    w.append(b);
  });
  const z = $('whoSet');
  if (z.contains(document.activeElement)) return;
  z.textContent = '';
  S.who.forEach((q, i) => {
    const d = mk('div'),
      c = mk('input'),
      n = mk('input');
    c.type = 'color';
    c.value = q.c;
    c.setAttribute('aria-label', q.n + '的颜色');
    n.type = 'text';
    n.maxLength = 12;
    n.value = q.n;
    n.setAttribute('aria-label', '名字');
    c.oninput = () => {
      S.who[i].c = c.value;
      paint();
    };
    c.onchange = () => after();
    n.onchange = () => {
      S.who[i].n = n.value.trim() || q.n;
      after();
    };
    d.append(c, n);
    z.append(d);
  });
}

/* 面板跟着现在的选择刷新 */
function styleForm() {
  if (stepNo !== 3 || !show.length) return;
  const i = hereI(),
    x = S.lines[i],
    s = show.find(q => q.i === i);
  if (!x) return;
  for (const b of $('scope').children) press(b, b.dataset.v === scope);
  for (const b of $('ltabs').children) b.setAttribute('aria-selected', b.dataset.t === ltab);
  $('look').dataset.t = ltab;
  $('look').querySelector('.scope').hidden = ltab === 'col' || ltab === 'more';
  const ids = [...new Set(S.lines.map(q => q.sec))],
    n = ids.indexOf(x.sec) + 1;
  $('scNote').textContent =
    scope === 'all'
      ? '点一个，整首歌都换。想分开换，选“这一段”。'
      : scope === 'sec'
        ? `第 ${n} 段${x.cho ? '（副歌）' : ''}，共 ${ids.length} 段。点预览下面的小卡片换到别的段。`
        : `“${x.text}”。用 ↑ ↓ 换句子。`;
  const cb = same_('cb'),
    F_ = s ? fxOf(s) : {};
  for (const b of $('combos').children) {
    press(b, cb === b.dataset.v);
    b.classList.toggle('now', cb !== b.dataset.v && F_.id === b.dataset.v);
  }
  press($('fxAuto'), cb === null && !['mo', 'lk', 'ly'].some(k => same_(k) !== null));
  for (const [p, k] of [
    ['mos', 'mo'],
    ['lks', 'lk'],
    ['lys', 'ly']
  ]) {
    const v = same_(k);
    for (const b of $(p).children) press(b, (v ?? (v === null ? '' : '?')) === b.dataset.v);
  }
  emForm();
  const st = same_('style'),
    bg = same_('bg');
  for (const b of $('styles').children) {
    press(b, bg === null && (st === null ? '' : String(st)) === b.dataset.v);
    b.classList.toggle('now', !!s && !x.bg && String(s.st) === b.dataset.v);
  }
  $('photoF').hidden = !x.bg;
  $('pan').value = x.pan || '';
  if (x.bg)
    $('bgName').textContent = MEDIA[x.bg]
      ? MEDIA[x.bg].name + (x.bgs ? `，这一段一共 ${x.bgs.length + 1} 张` : '')
      : '这个文件不在了，请重新选择';
  $('bgy').value = x.bgy || '';
  $('dim').value = S.dim ?? 0.45;
  for (const b of $('themes').children) press(b, b.dataset.v === (S.theme || ''));
  for (const b of $('fonts').children) press(b, b.dataset.v === String(S.font ?? ''));
  for (const b of $('zhs').children) press(b, +b.dataset.v === (S.zh || 0));
  $('gap').value = S.gap || '';
  $('card').value = S.card;
  for (const k of ['ttl', 'sub', 'endt']) if (document.activeElement !== $(k)) $(k).value = S[k];
  $('boost').value = S.boost || 'mid';
  for (const k of ['blend', 'burst']) $(k).checked = S[k] !== false;
  $('cut').value = S.cut;
  $('voice').value = S.voice;
  if (document.activeElement !== $('seal')) $('seal').value = S.seal || '';
  const c = new Set(S.lines.filter(q => q.cho).map(q => q.sec)).size;
  $('choNote').textContent = c ? `认出 ${c} 段副歌，进度条上标了黄色。` : '没有找到重复的副歌，可以在下面手动标。';
  $('cho').checked = !!x.cho;
  $('brk').checked = i === 0 || x.sec !== S.lines[i - 1].sec;
  $('brk').disabled = i === 0;
  $('icons').checked = S.icons !== false;
  $('moves').checked = S.moves !== false;
  $('lic').value = x.icon || '';
  $('lic').options[0].textContent = '自动' + (s && s.ai ? `（现在是${ICON_ZH[s.ai]}）` : '（这句没有）');
  $('bpm').value = beats.length > 1 ? Math.round((60 * (beats.length - 1)) / (lastOf(beats) - beats[0])) : '';
  whoForm();
}
bus.on('step', n => {
  if (n === 3) {
    styleForm();
  }
});
bus.on('edited select', () => {
  if (stepNo === 3) {
    styleForm();
  }
});
bus.on('line', () => {
  if (stepNo === 3 && playing) styleForm();
});
