/* 文件可能被改过、来自别人，或者是早先的版本做的：只取认识的内容，并检查类型和范围。
   早先项目里的歌词、时间、分段都留着，样子换成现在的 */
function cleanProject(d) {
  if (!d || !Array.isArray(d.lines)) throw Error('project');
  const R = blank(),
    str = (v, n = 400) => (typeof v === 'string' ? v.slice(0, n) : ''),
    num = (v, a, b, f = null) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : f),
    own = v => (ownPic(v) ? v : ''),
    span = c => (c && num(c.a, 0, 1e5) != null && num(c.b, 0, 1e5) > c.a ? { a: c.a, b: c.b } : null),
    time = t => num(t, -2, 1e5),
    /* 早先的样子换成现在的：五种味道变成颜色，风格按歌词重新挑；封面、唱片那两种没有了，当成拼贴 */
    was = { retro: 'retro', news: 'news', night: 'night', sweet: 'sweet' },
    best = rankStyles([d.ttl, ...d.lines.map(x => x?.text)].filter(v => typeof v === 'string').join('\n'))[0],
    look = o => {
      const m = o.tpl === 'film' ? 'sub' : ['roll', 'ktv'].includes(o.tpl) ? 'ktv' : o.mode;
      return {
        style: STYLES.some(s => s.id === o.style) ? o.style : best,
        paper: Object.hasOwn(SKINS, o.paper || '') && !o.tpl ? o.paper : was[o.tpl] || '',
        mode: ['word', 'sub', 'ktv'].includes(m) ? m : '',
        face: FONTS[o.face] ? o.face : null,
        pen: o.pen !== false,
        play: o.play !== false,
        /* 早先做的项目没有这一项，还照原来的 */
        vary: o.vary === true,
        size: num(o.size ?? o.ink?.s, 0.5, 1.5, 1)
      };
    };
  for (const [k, n] of Object.entries({ text: 2e5, full: 2e5, ttl: 120, sub: 160, file: 300, name: 60 })) R[k] = str(d[k], n);
  if (typeof d.endt === 'string') R.endt = str(d.endt, 60);
  for (const k of ['draft', 'est', 'baked', 'loose', 'tune']) R[k] = d[k] === true;
  R.zhAs = ['tr', 'sung', 'body', 'translation'].includes(d.zhAs) ? d.zhAs : '';
  R.ratio = Object.hasOwn(SIZES, d.ratio || '') ? d.ratio : 'h';
  R.off = num(d.off, -1, 1, 0);
  R.seed = num(d.seed, 0, 1e6, 0);
  R.hero = d.hero === 'none' || own(d.hero) || pickOf(d.hero) ? d.hero : '';
  R.trOn = d.trOn !== false;
  R.film = own(d.film);
  R.seg = span(d.seg);
  R.clip = span(d.clip);
  if (!R.seg) R.full = '';
  if (d.lines.length) Object.assign(R, look(d));
  if (Array.isArray(d.mine)) R.mine = d.mine.filter(own).slice(0, 60);
  if (Array.isArray(d.outs)) {
    R.outs = d.outs
      .slice(0, 12)
      .filter(o => o && Object.hasOwn(SIZES, o.ratio || ''))
      .map(o => ({
        ratio: o.ratio,
        clip: span(o.clip),
        look: look(o.look || d)
      }));
    R.out = R.outs[d.out] ? d.out : 0;
  }
  const words = (m, n, v) => {
      const o = {};
      for (const k in m || {}) if (+k >= 0 && +k < n) o[+k] = v(m[k]);
      return Object.keys(o).length ? o : undefined;
    },
    line = x => {
      const o = { text: str(x.text), tr: str(x.tr), sec: num(x.sec, 0, 1e5, 0), t: time(x.t) },
        n = toks(o.text).length,
        at = x.at || x.bg,
        put = (k, v) => v && (o[k] = v);
      if (Array.isArray(x.wt) && x.wt.length === n && x.wt.every(t => time(t) != null)) o.wt = x.wt.slice();
      for (const k of ['e', 'end']) if (num(x[k], 0, 1e5) != null) o[k] = x[k];
      for (const k of ['cho', 'fix', 'weak', 'heard', 'wrote']) if (typeof x[k] === 'boolean') o[k] = x[k];
      put('hear', str(x.hear));
      if (/^[a-z0-9:,-]{1,200}$/.test(x.seen || '')) o.seen = x.seen;
      const shot = v => own(v) || pickOf(v),
        w = x.swap;
      if (x.icon === 'none' || shot(x.icon)) o.icon = x.icon;
      const also = Object.entries(x.also || {}).filter(([k, v]) => /^[12]$/.test(k) && (v === 'none' || shot(v)));
      if (also.length) o.also = Object.fromEntries(also);
      if (w && shot(w.id) && [w.w, w.at, w.n].every(Number.isInteger) && w.w >= 0 && w.w < n && w.at >= 0 && w.n > 0) o.swap = { w: w.w, at: w.at, n: w.n, ch: str(w.ch, 4), id: w.id };
      if (Object.hasOwn(FORMS, x.shot || '')) o.shot = x.shot;
      if (Object.hasOwn(ACTS, x.act || '')) o.act = x.act;
      if (Object.hasOwn(PLACES, at || '') || own(at)) o.at = at;
      put('pin', words(x.pin, n, () => 1));
      put('br', words(x.br, n, () => 1));
      if (R.draft) put('low', words(x.low, n, v => str(v, 8)));
      const pos = Object.entries(x.pos || {}).filter(([k, p]) => p && /^[hvps](sub|ktv)?$/.test(k));
      if (pos.length) o.pos = Object.fromEntries(pos.map(([k, p]) => [k, { x: num(p.x, -1, 1, 0), y: num(p.y, -1, 1, 0), s: num(p.s, 0.3, 2.5, 1) }]));
      return o;
    },
    real = x => x && typeof x.text === 'string' && x.text.trim();
  R.lines = d.lines.slice(0, 3000).filter(real).map(line);
  if (Array.isArray(d.miss))
    R.miss = d.miss
      .filter(m => m && Array.isArray(m.L) && time(m.a) != null && time(m.b) != null)
      .slice(0, 200)
      .map(m => ({ a: m.a, b: m.b, n: num(m.n, 0, 1e4, 0), p: num(m.p, 0, 1, 0), no: m.no === true, L: m.L.filter(real).map(x => ({ ...line(x), ok: x.ok === true })) }));
  return R;
}
