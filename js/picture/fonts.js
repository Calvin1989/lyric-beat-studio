/* 字体，以及把一句歌词排进给定的框里 */
const F = [
  { f: '"LK Poster Heavy"', w: '400', s: '' },
  { f: '"LK Round Bold"', w: '400', s: '' },
  { f: '"Caveat Brush"', w: '400', s: '' },
  { f: '"DM Serif Display"', w: '400', s: 'italic ' },
  { f: '"LK Retro Serif"', w: '400', s: '' },
  { f: '"Fredoka"', w: '600', s: '' },
  { f: '"Bebas Neue"', w: '400', s: '' },
  { f: '"Pacifico"', w: '400', s: '' },
  { f: '"Special Elite"', w: '400', s: '' },
  { f: '"LK Classic Serif"', w: '800', s: 'italic ' }
];
const FONT_ZH = ['厚重海报', '圆润粗体', '手写笔刷', '优雅斜体', '复古粗衬线', '可爱圆体', '窄长大写', '花体签名', '打字机', '经典斜体'];
/* 视频里只用随项目附带的免费可商用字体，不用系统里的微软雅黑、苹方。授权原文在 licenses */
const ZH = [
    { n: '思源黑体', f: '"Noto Sans SC"', w: 700, css: 'css/zh-noto.css' },
    { n: '站酷快乐体', f: '"ZCOOL KuaiLe"', w: 400, css: 'css/zh-kuaile.css' },
    { n: '马善政毛笔', f: '"Ma Shan Zheng"', w: 400, css: 'css/zh-brush.css' },
    { n: '思源宋体', f: '"Noto Serif SC"', w: 700, css: 'css/zh-serif.css' }
  ],
  zhOf = () => ZH[zhNo()] || ZH[0];
const zhCss = {};
/* k 是另外还想用的一款，缩略图提前要字体时用 */
function needZh(k) {
  for (const z of new Set([...zhUsed(), k || 0].map(i => ZH[i] || ZH[0])))
    if (!zhCss[z.css])
      zhCss[z.css] = new Promise(ok => {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = z.css;
        l.onload = l.onerror = ok;
        document.head.append(l);
      });
  return Promise.all(Object.values(zhCss));
}
/* 自己导入的字体：文件存在浏览器里，中英文都用它；它没有的字，用上面选的字体补上 */
const ownOk = new Set(),
  ownOf = () => (S.own && ownOk.has(S.own.id) && inked?.f == null && inked?.z == null ? `"${S.own.id}",` : '');
async function putFont(id, blob) {
  if (ownOk.has(id)) return;
  document.fonts.add(await new FontFace(id, await blob.arrayBuffer()).load());
  ownOk.add(id);
}
async function needOwn() {
  if (!S.own || ownOk.has(S.own.id)) return;
  const id = S.own.id,
    f = await keptFile(id);
  if (f) await putFont(id, f).catch(() => {});
}
/* 现在用的是哪几款字体，存画好的字时当记号用 */
const fontKey = () => [fk(''), zhNo(), ownOf()].join('|');
const CJK = ',"Noto Sans SC",sans-serif';
const font = (k, z, c) => {
    if (c) return trFont(z);
    const o = ownOf();
    return o ? `400 ${z}px ${o}${F[k].f}${CJK}` : `${F[k].s}${F[k].w} ${z}px ${F[k].f}${CJK}`;
  },
  trFont = z => {
    const y = zhOf(),
      o = ownOf();
    return `${o ? 400 : y.w} ${z}px ${o}${y.f},"Noto Sans SC",sans-serif`;
  };
async function loadFonts() {
  const ink = S.lines.some(x => /[\u4e00-\u9fff]/.test(x.text)) && needInk();
  const tx = S.lines.map(x => x.text + (x.tr || '')).join('') + S.ttl + S.sub + S.endt + 'A字';
  try {
    await Promise.race([
      Promise.all([needZh(), needOwn()]).then(() =>
        Promise.all([
          ink,
          ...F.map((_, k) => document.fonts.load(font(k, 40), tx)),
          document.fonts.load(trFont(40), tx),
          ...[...zhUsed()].map(i => document.fonts.load(`${ZH[i].w} 40px ${ZH[i].f}`, tx))
        ])
      ),
      new Promise(r => setTimeout(r, 12000))
    ]);
  } catch (e) {}
  cache.clear();
  bus.emit('fonts');
  paint();
}
const cache = new Map();
/* 一个词比同一行别的词大多少：重点词放大，唱得响的也大一点 */
const sizeOf = w => (w.em === 'big' ? 1.32 : 1) * (w.v || 1);
function fit(key, words, k, mw, mh, lh = 1.02, max = 430) {
  k = fk(k);
  const id = key + '|' + cv.width + '|' + k + words.map(w => (w.em ? w.em[0] : '')).join(','),
    tall = words.some(w => w.em === 'big') ? 1.14 : Math.max(1, ...words.map(w => (w.v || 1) * 0.94));
  let c = cache.get(id);
  if (c) return c;
  const cx = words.some(w => isC(w.w));
  /* 自己定了换行的，就只在那里换，放不下宁可缩小；滚动的歌词字号固定，还是会多换几行 */
  const own = mh < 1e6 && brokenAt(words);
  const wrap = z => {
    g.font = font(k, z, cx);
    const sp = Math.max(z * 0.24, g.measureText(' ').width),
      R = [[]];
    let x = 0;
    for (const w of words) {
      const q = g.measureText(w.w).width * sizeOf(w),
        s = x && w.sp ? sp : 0;
      if (x && w.br) {
        R.push([]);
        x = 0;
      } else if (x && x + s + q > mw) {
        if (own) return null;
        const o = R[R.length - 1],
          mv = [];
        if (w.gl) {
          let k = o.length - 1;
          while (k > 0 && o[k].w.gl) k--;
          if (k > 0) mv.push(...o.splice(k));
        }
        R.push(mv);
        x = 0;
        for (const m of mv) {
          m.x = x;
          x += m.q;
        }
      }
      const r = R[R.length - 1];
      r.push({ w, x: x ? x + s : 0, q });
      x = (x ? x + s : 0) + q;
      if (q > mw) return null;
    }
    return R.length * z * lh * tall <= mh ? R : null;
  };
  let a = 28,
    b = max;
  while (b - a > 2) {
    const m = (a + b) / 2;
    wrap(m) ? (a = m) : (b = m);
  }
  const R = wrap(a) || [words.map((w, i) => ({ w, x: i * 40, q: 40 }))];
  lh *= tall;
  c = {
    z: a,
    h: R.length * a * lh,
    items: R.flatMap((r, j) => {
      const e = r[r.length - 1],
        wd = e ? e.x + e.q : 0;
      return r.map(o => ({ w: o.w, x: o.x - wd / 2 + o.q / 2, y: (j - (R.length - 1) / 2) * a * lh, q: o.q, c: cx }));
    })
  };
  cache.set(id, c);
  return c;
}

bus.on('built', () => cache.clear());
bus.on('words', loadFonts);
