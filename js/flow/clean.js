/* 文件可能被改过或来自别人，只取认识的内容，并检查类型和范围 */
function cleanProject(d) {
  if (d && Array.isArray(d.lines)) d = oldLook(d);
  if (!d || !Array.isArray(d.lines)) throw Error('project');
  const B = blank(),
    str = (v, n = 400) => (typeof v === 'string' ? v.slice(0, n) : ''),
    num = (v, a, b, f = null) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : f),
    idx = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : null),
    col = v => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : ''),
    id = v => (typeof v === 'string' && /^m[\w]{4,30}$/.test(v) ? v : undefined),
    R = { ...B };
  R.text = str(d.text, 2e5);
  R.zhAs = ['tr', 'sung', 'body', 'translation'].includes(d.zhAs) ? d.zhAs : '';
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
  R.trC = col(d.trC);
  R.own = d.own && id(d.own.id) ? { id: d.own.id, n: str(d.own.n, 60) || '自己的字体' } : null;
  R.film = id(d.film) || '';
  R.cover = d.cover === 'none' ? 'none' : id(d.cover) || '';
  if (d.seg && num(d.seg.a, 0, 1e5) != null && num(d.seg.b, 0, 1e5) > d.seg.a + 1) R.seg = { a: d.seg.a, b: d.seg.b };
  R.full = R.seg ? str(d.full, 2e5) : '';
  R.draft = d.draft === true;
  R.plain = d.plain === true;
  for (const k of ['snap', 'ripple', 'preview', 'icons', 'moves', 'baked', 'est', 'ear', 'blend', 'burst'])
    if (typeof d[k] === 'boolean') R[k] = d[k];
  R.off = num(d.off, -1, 1, 0);
  R.seed = num(d.seed, 0, 1e6, 0);
  R.fseed = num(d.fseed, 0, 1e6, 0);
  R.dim = num(d.dim, 0, 0.85, 0.45);
  R.blur = num(d.blur, 0, 1, 0);
  R.bpm = num(d.bpm, 40, 220);
  R.shift = d.shift ? 1 : 0;
  R.down = num(d.down, -1e5, 1e5);
  R.pics = Object.hasOwn(PICS, d.pics || '') ? d.pics || '' : '';
  R.theme = THEMES.some(t => t.id === d.theme) ? d.theme : '';
  R.font = idx(d.font, F.length);
  R.zh = idx(d.zh, ZH.length) || 0;
  R.boost = ['off', 'soft', 'mid', 'hard'].includes(d.boost) ? d.boost : 'mid';
  R.cut = Object.hasOwn(CUTS, d.cut || '') ? d.cut : '';
  R.voice = Object.hasOwn(VOICE, d.voice || '') ? d.voice : 'soft';
  R.seal = str(d.seal, 8);
  R.name = str(d.name, 60);
  R.tpl = TEMPLATES.some(t => t.id === d.tpl) ? d.tpl : '';
  R.mode = Object.hasOwn(MODES, d.mode || '') ? d.mode || '' : '';
  R.spec = Object.hasOwn(SPECS, d.spec || '') ? d.spec || '' : '';
  R.bar = Object.hasOwn(BARS, d.bar || '') ? d.bar || '' : '';
  R.deco = col(d.deco) || B.deco;
  const k_ = d.ink || {},
    l_ = d.logo || {};
  R.ink = {
    c: col(k_.c),
    o: col(k_.o),
    w: num(k_.w, 0.02, 0.16, B.ink.w),
    s: num(k_.s, 0.5, 1.5, 1),
    b: col(k_.b),
    d: num(k_.d, 0.1, 1, B.ink.d)
  };
  R.fade = { a: num(d.fade?.a, 0, 5, B.fade.a), z: num(d.fade?.z, 0, 5, B.fade.z) };
  R.logo = {
    t: str(l_.t, 40),
    img: id(l_.img) || '',
    at: Object.hasOwn(SPOTS, l_.at || '') ? l_.at : 'rt',
    o: num(l_.o, 0.15, 1, B.logo.o),
    s: num(l_.s, 0.5, 2.5, 1)
  };
  if (d.clip && num(d.clip.a, 0, 1e5) != null && num(d.clip.b, 0, 1e5) > d.clip.a) R.clip = { a: d.clip.a, b: d.clip.b };
  if (Array.isArray(d.outs)) {
    R.outs = d.outs
      .slice(0, 12)
      .filter(o => o && Object.hasOwn(SIZES, o.ratio || ''))
      .map(o => ({
        ratio: o.ratio,
        safe: Object.hasOwn(SAFE, o.safe || '') ? o.safe : '',
        clip: o.clip && num(o.clip.a, 0, 1e5) != null && num(o.clip.b, 0, 1e5) > o.clip.a ? { a: o.clip.a, b: o.clip.b } : null,
        ...(o.look ? { look: cleanLook(o.look) } : {})
      }));
    if (d.base) R.base = cleanLook(d.base) || null;
    R.out = idx(d.out, R.outs.length) || 0;
  }
  if (Array.isArray(d.who))
    R.who = B.who.map((w, i) => ({ n: str(d.who[i]?.n, 20) || w.n, c: /^#[0-9a-f]{6}$/i.test(d.who[i]?.c) ? d.who[i].c : w.c }));
  const pos_ = p => {
    const o = {};
    /* 后面带 2、3、4 的是滚动、底部字幕、KTV 各自的位置 */
    for (const r of Object.keys(SIZES).flatMap(r => [r, r + '2', r + '3', r + '4']))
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
      for (const k of ['cho', 'fix', 'weak', 'heard']) if (typeof x[k] === 'boolean') o[k] = x[k];
      for (const k of ['pick', 'style']) if (idx(x[k], SCENES.length) != null) o[k] = x[k];
      if (typeof x.seen === 'string' && /^[a-z0-9:,-]{1,200}$/.test(x.seen)) o.seen = x.seen;
      /* 早先的项目是按单个字配的图案，常配错，重新配一遍 */
      if (typeof d.pics === 'string' && (x.ai === '' || (typeof x.ai === 'string' && Object.hasOwn(PICTURES, x.ai)))) o.ai = x.ai;
      if (typeof x.icon === 'string' && (x.icon === 'none' || Object.hasOwn(PICTURES, x.icon) || id(x.icon) || isEmoji(x.icon)))
        o.icon = x.icon;
      if (typeof x.put === 'string' && (Object.hasOwn(PUTS, x.put) || Object.hasOwn(SKIES, x.put))) o.put = x.put;
      if (x.pin && typeof x.pin === 'object') {
        o.pin = {};
        for (const k in x.pin) if (+k < n) o.pin[+k] = 1;
      }
      if (R.draft && x.low && typeof x.low === 'object') {
        o.low = {};
        for (const k in x.low) if (+k < n) o.low[+k] = str(x.low[k], 8);
      }
      if (x.br && typeof x.br === 'object') for (const k in x.br) if (+k > 0 && +k < n) o.br = { ...o.br, [+k]: 1 };
      takeFx(x, o);
      for (const k of ['fx', 'cb']) if (comboOf(x[k])) o[k] = x[k];
      if (id(x.bg)) {
        o.bg = x.bg;
        if (Object.hasOwn(OLD_Y, x.bgy || '')) o.bgy = x.bgy;
        if (num(x.dim, 0, 0.85) != null) o.dim = num(x.dim, 0, 0.85);
        if (num(x.blur, 0, 1) != null) o.blur = num(x.blur, 0, 1);
        if (Array.isArray(x.bgs)) o.bgs = x.bgs.filter(id).slice(0, 40);
        if (Object.hasOwn(PANS, x.pan || '')) o.pan = x.pan;
        if (Array.isArray(x.bgt))
          o.bgt = x.bgt
            .filter(t => num(t, 0, 1e5) != null)
            .slice(0, 300)
            .sort((a, b) => a - b);
        /* 视频从第几秒放起、照片露出哪一部分，只留这一段真用到的 */
        for (const k of [o.bg, ...(o.bgs || [])]) {
          const v = num(x.vin?.[k], 0, 1e5),
            f = x.foc?.[k];
          if (v) o.vin = { ...o.vin, [k]: v };
          if (Array.isArray(f) && num(f[0], 0, 1) != null && num(f[1], 0, 1) != null)
            o.foc = { ...o.foc, [k]: [num(f[0], 0, 1), num(f[1], 0, 1)] };
        }
      }
      if (idx(x.who, 3) != null) o.who = x.who;
      if (x.pos) o.pos = pos_(x.pos);
      if (cleanInk(x.ink)) o.ink = cleanInk(x.ink);
      if (x.em && typeof x.em === 'object') {
        o.em = {};
        for (const k in x.em) if (+k < n && ['big', 'line', 'glow', 'box'].includes(x.em[k])) o.em[+k] = x.em[k];
      }
      return o;
    });
  return R;
}
