/* 字体，以及把一句歌词排进给定的框里。一款字体管中英文两种字，视频里只用随项目附带的免费可商用字体，授权原文在 licenses */
const FONTS = [
  { n: '厚重海报', en: '400 _ "LK Poster Heavy"', zh: '700 _ "Noto Sans SC"', css: 'css/zh-noto.css' },
  { n: '圆润可爱', en: '400 _ "LK Round Bold"', zh: '400 _ "ZCOOL KuaiLe"', css: 'css/zh-kuaile.css' },
  { n: '复古衬线', en: '400 _ "LK Retro Serif"', zh: '700 _ "Noto Serif SC"', css: 'css/zh-serif.css' },
  { n: '窄长电影', en: '400 _ "Bebas Neue"', zh: '700 _ "Noto Sans SC"', css: 'css/zh-noto.css' },
  { n: '手写毛笔', en: '400 _ "Caveat Brush"', zh: '400 _ "Ma Shan Zheng"', css: 'css/zh-brush.css' }
];
/* 现在用第几款：自己挑的优先，没挑就用这种颜色配的 */
const fontNo = () => (FONTS[S.face] ? S.face : skinNow().font),
  fontNow = () => FONTS[fontNo()],
  /* 存画好的字时当记号用 */
  fontKey = () => fontNo() + '|';
const zhCss = {};
/* 中文字体大，用到才载入。思源黑体垫底，别的字体缺的字由它补上 */
function needZh(k = fontNo()) {
  for (const css of new Set([FONTS[0].css, FONTS[k].css]))
    zhCss[css] ??= new Promise(ok => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = css;
      l.onload = l.onerror = ok;
      document.head.append(l);
    });
  return Promise.all(Object.values(zhCss));
}
/* z 号字。zh 是不是中文 */
const font = (z, zh, k = fontNow()) => (zh ? k.zh : k.en).replace('_ ', `${z}px `) + `,${zh ? '' : k.zh.split('_ ')[1] + ','}"Noto Sans SC",sans-serif`,
  trFont = z => font(z, true);
async function loadFonts() {
  const tx = S.lines.map(x => x.text + (x.tr || '')).join('') + S.ttl + S.sub + S.endt + 'A字';
  try {
    await Promise.race([
      needZh().then(() => Promise.all([font(40), font(40, true), '700 40px "Noto Sans SC"'].map(f => document.fonts.load(f, tx)))),
      new Promise(r => setTimeout(r, 12000))
    ]);
  } catch (e) {}
  cache.clear();
  bus.emit('fonts');
  paint();
}
const cache = new Map();
/* 把一串词排进 mw × mh 里，字能多大就多大。返回 { z 字号, h 多高, items: [{ w, x, y, q 多宽, c 是不是中文 }] }，坐标以正中为 0 */
function fit(key, words, mw, mh, lh, max) {
  const id = [key, cv.width, mw | 0, mh | 0, max | 0, fontKey()].join('|');
  let c = cache.get(id);
  if (c) return c;
  const cx = words.some(w => isC(w.w)),
    /* 自己定了换行的，就只在那里换，放不下宁可缩小；字幕的字号固定，还是会多换几行 */
    own = mh < 1e6 && words.some((w, i) => i && w.br);
  const wrap = (z, mw_ = mw) => {
    g.font = font(z, cx);
    const sp = Math.max(z * 0.24, g.measureText(' ').width),
      R = [[]];
    let x = 0;
    for (const w of words) {
      const q = g.measureText(w.w).width,
        s = x && w.sp ? sp : 0;
      if (x && w.br) {
        R.push([]);
        x = 0;
      } else if (x && x + s + q > mw_) {
        if (own) return null;
        const o = lastOf(R),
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
      lastOf(R).push({ w, x: x ? x + s : 0, q });
      x = (x ? x + s : 0) + q;
      if (q > mw_) return null;
    }
    /* 最后一行孤零零一个字的不要，宁可小一点 */
    const end = lastOf(R);
    if (mh < 1e6 && !own && R.length > 1 && words.length > 3 && end.length === 1 && end[0].w.w.length === 1) return null;
    return R.length * z * lh <= mh ? R : null;
  };
  let a = 28,
    b = max;
  while (b - a > 2) {
    const m = (a + b) / 2;
    wrap(m) ? (a = m) : (b = m);
  }
  let R = wrap(a) || [words.map((w, i) => ({ w, x: i * 40, q: 40 }))];
  /* 行数不变，把每一行收得差不多长，免得最后一行只剩一个字 */
  for (let k = 0.95; R.length > 1 && !own && k > 0.4; k -= 0.05) {
    const Q = wrap(a, mw * k);
    if (!Q || Q.length > R.length) break;
    R = Q;
  }
  c = {
    z: a,
    h: R.length * a * lh,
    items: R.flatMap((r, j) => {
      const e = lastOf(r),
        wd = e ? e.x + e.q : 0;
      return r.map(o => ({ w: o.w, x: o.x - wd / 2 + o.q / 2, y: (j - (R.length - 1) / 2) * a * lh, q: o.q, c: cx }));
    })
  };
  cache.set(id, c);
  return c;
}
bus.on('built', () => cache.clear());
bus.on('words', loadFonts);
