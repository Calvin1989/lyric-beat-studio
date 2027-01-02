/* 挑几句存成图：一句一张，或者拼成一张长图、宫格。cover.js 管预览，这里管挑哪几句、怎么画 */
const some = { on: new Set() /* 挑了哪几句，记的是 S.lines 里的那一行 */, at: null /* 刚点的那一句，一句一张时预览它 */, way: 'one', r: '' };
const someNow = () => show.filter(s => some.on.has(S.lines[s.i])),
  someGo = () => {
    const n = someNow().length;
    return !n ? '先挑一句' : some.way === 'one' && n > 1 ? `保存 ${n} 张图片` : '保存图片';
  };
/* 打开时先挑好现在停着的这一句 */
function someOpen() {
  const t = now();
  for (const x of some.on) if (!S.lines.includes(x)) some.on.delete(x);
  if (!someNow().length) {
    const s = show.findLast(s => s.t <= t + 0.01) || show[0];
    some.on.add(S.lines[s.i]);
    some.at = S.lines[s.i];
  }
  some.r ||= S.ratio;
  someForm();
  someList();
}
function someForm() {
  for (const b of $('sWay').children) press(b, b.dataset.v === some.way);
  for (const b of $('sRatio').children) press(b, b.dataset.v === some.r);
  for (const b of $('sList').children) press(b, some.on.has(b.line));
  $('sAll').textContent = someNow().length === show.length ? '都不要' : '全都要';
}
const someNew = () => {
  someForm();
  redoExp();
  covSoon();
};
/* 小图一张张补上，不挡着点 */
let listNo = 0;
async function someList() {
  const me = ++listNo,
    going = () => me === listNo && kind === 'some' && page === 'export';
  $('sList').replaceChildren(
    ...show.map(s => {
      const b = mk('button'),
        c = mk('canvas');
      b.line = S.lines[s.i];
      [c.width, c.height] = [224, 126];
      b.title = b.line.text;
      b.append(c, mk('small', '', b.line.text));
      b.onclick = () => {
        some.on.has(b.line) ? some.on.delete(b.line) : some.on.add(b.line);
        some.at = b.line;
        someNew();
      };
      return b;
    })
  );
  someForm();
  await loadFonts();
  await needWorld();
  for (const [k, s] of [...show].entries()) {
    await new Promise(ok => setTimeout(ok, 8));
    if (!going()) return;
    const c = $('sList').children[k]?.firstChild;
    if (c) await lineArt(c, s, going, true);
  }
}
/* 把第 s 句唱完时的样子画进 c。字的大小按画布算，换了大小要把排好的版面清掉 */
const lineArt = async (c, s, going, words) => {
  const t = goodAt(s);
  await mediaAt(t);
  await inkSure(
    () => {
      cache.clear();
      onCanvas(
        c,
        () => {
          pen.hush = !words;
          frame(t);
        },
        { ...beatAt(t), p: 0.4 }
      );
      cache.clear();
    },
    going,
    words
  );
};
/* 一行放几张，才最接近方的、空格最少 */
const gridOf = n => (n < 4 ? n : n === 4 ? 2 : n < 10 ? 3 : 4),
  TALL = 15600;
/* 长图平时一行一张。挑得太多、排下来太长，就两三张一行，不然每张都缩得看不清 */
function longOf(n, w, h) {
  let c = 1;
  while (c < 4 && (TALL / (h * Math.ceil(n / c))) * w < 700) c++;
  return c;
}
async function someDraw(P, going) {
  await loadFonts();
  await needWorld();
  const A = someNow(),
    [w, h] = SIZES[some.r];
  if (!going()) return;
  if (!A.length || some.way === 'one') {
    const s = A.find(s => S.lines[s.i] === some.at) || A[0];
    [P.width, P.height] = [w, h];
    if (s) await lineArt(P, s, going, inked);
    return;
  }
  const cols = some.way === 'long' ? longOf(A.length, w, h) : gridOf(A.length),
    rows = Math.ceil(A.length / cols),
    /* 一张图不能太大：总的点数、高，都有上限 */
    k = Math.min(1, (some.way === 'long' ? Math.max(1080, cols * 720) : Math.min(3240, cols * 1620)) / (w * cols), Math.sqrt((PIC_MAX * 0.94) / (w * h * cols * rows)), TALL / (h * rows)),
    c = document.createElement('canvas'),
    a = (c.width = Math.round(w * k)),
    b = (c.height = Math.round(h * k)),
    gap = Math.round(Math.min(a, b) * 0.02);
  P.width = a * cols + gap * (cols + 1);
  P.height = b * rows + gap * (rows + 1);
  const q = P.ctx || (P.ctx = P.getContext('2d', { alpha: false }));
  q.fillStyle = skinNow().rim;
  q.fillRect(0, 0, P.width, P.height);
  for (const [i, s] of A.entries()) {
    await lineArt(c, s, going, inked);
    if (!going()) return;
    const j = Math.floor(i / cols),
      /* 最后一行没放满，就摆在中间 */
      n = Math.min(cols, A.length - j * cols),
      x0 = (P.width - n * a - (n - 1) * gap) / 2;
    q.drawImage(c, x0 + (i % cols) * (a + gap), gap + j * (b + gap));
    await new Promise(ok => setTimeout(ok));
  }
}
/* 返回 [{ n 文件名, b 图 }]，中途换去做别的就返回空 */
async function saveSome() {
  const A = someNow(),
    me = ++covNo,
    going = () => me === covNo && kind === 'some',
    jpg = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92)),
    tag = s => S.lines[s.i].text.replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 20) || '没有字',
    L = [];
  $('expGo').disabled = true;
  try {
    if (some.way !== 'one') {
      $('expMsg').textContent = '正在拼……';
      await someDraw($('cprev'), going);
      return going() ? [{ n: fileName(some.way === 'long' ? ' 长图.jpg' : ' 宫格.jpg'), b: await jpg($('cprev')) }] : null;
    }
    const c = document.createElement('canvas');
    [c.width, c.height] = SIZES[some.r];
    for (const [i, s] of A.entries()) {
      if (A.length > 1) $('expMsg').textContent = `正在画第 ${i + 1} 张，共 ${A.length} 张……`;
      await lineArt(c, s, going, inked);
      if (!going()) return null;
      L.push({ n: A.length > 1 ? `${String(i + 1).padStart(2, '0')} ${tag(s)}.jpg` : fileName(` ${tag(s)}.jpg`), b: await jpg(c) });
    }
    return L;
  } finally {
    $('expGo').disabled = !someNow().length && kind === 'some';
    if (!going()) $('expMsg').textContent = '';
    else if (some.way === 'one') covSoon();
  }
}
$('sWay').onclick = e => {
  const v = e.target.dataset.v;
  if (!v || v === some.way) return;
  some.way = v;
  someNew();
};
for (const v in RATIOS) {
  const b = mk('button', '', RATIOS[v][0]);
  b.dataset.v = v;
  b.onclick = () => {
    some.r = v;
    someNew();
  };
  $('sRatio').append(b);
}
$('sAll').onclick = () => {
  const all = someNow().length === show.length;
  some.on.clear();
  if (!all) for (const s of show) some.on.add(S.lines[s.i]);
  someNew();
};
