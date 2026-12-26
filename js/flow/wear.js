/* 一首歌的几个版本，可以各有各的样子。平时大家共用一套：版本里没有 look，就是共用的；
   给某个版本单独选了模板，它的样子就收在自己的 look 里，这时大家共用的那套先存在 S.base。
   歌词和时间永远只有一份，所以 look 里每句只记样子，用 k（这句的字）来认是哪一句 */
const OUT_SET = [...LOOK_KEYS, 'dim', 'blur', 'seed', 'fseed'],
  OUT_LINE = SEC_LOOK.filter(k => k !== 'cho');
const only = (o, K) => Object.fromEntries(K.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const lookNow = () =>
  structuredClone({ tpl: S.tpl, own: S.own, set: only(S, OUT_SET), lines: S.lines.map(x => ({ k: keyOf(x.text), ...only(x, OUT_LINE) })) });
/* 换上存着的样子。存了以后又改过歌词的，对得上的句子用原来的，新加的跟着旁边那句 */
function wearLook(o) {
  const q = structuredClone(o),
    A = q.lines.map(x => x.k),
    B = S.lines.map(x => keyOf(x.text)),
    P = A.length === B.length ? B.map((_, i) => i) : matchUp(A, B);
  Object.assign(S, q.set);
  S.tpl = q.tpl;
  S.own = q.own;
  S.lines.forEach((x, i) => {
    let j = P[i];
    for (let d = 1; j < 0 && d < P.length; d++) j = Math.max(P[i - d] ?? -1, -1) >= 0 ? P[i - d] : (P[i + d] ?? -1);
    for (const k of OUT_LINE) delete x[k];
    if (j >= 0) Object.assign(x, only(structuredClone(q.lines[j]), OUT_LINE));
  });
}
/* 别人的项目文件里的，只取认识的内容 */
function cleanLook(o) {
  if (!o || !Array.isArray(o.lines) || typeof o.set !== 'object') return undefined;
  const P = cleanProject({ blend: true, ...o.set, tpl: o.tpl, own: o.own, lines: o.lines.map(x => ({ ...x, text: '字' })) });
  return {
    tpl: P.tpl,
    own: P.own,
    set: only(P, OUT_SET),
    lines: P.lines.map((x, i) => ({ k: String(o.lines[i].k ?? '').slice(0, 400), ...only(x, OUT_LINE) }))
  };
}
/* 手上改的先记回现在这个版本 */
const outNow = () => ({
    ratio: S.ratio,
    safe: S.safe,
    clip: S.clip && { ...S.clip },
    ...(S.outs[S.out]?.look ? { look: lookNow() } : {})
  }),
  syncOut = () => {
    if (S.outs.length) S.outs[S.out] = outNow();
  };
/* 换到第 k 个版本，只换数据 */
function turnOut(k) {
  syncOut();
  const was = S.outs[S.out],
    o = S.outs[k];
  if (!was.look && o.look) S.base = lookNow();
  if (o.look) wearLook(o.look);
  else if (was.look && S.base) {
    wearLook(S.base);
    S.base = null;
  }
  S.out = k;
  S.safe = o.safe;
  S.clip = o.clip && { ...o.clip };
  S.ratio = o.ratio;
}
/* 现在这个版本从此有自己的样子。只有一个版本时用不着 */
function ownLook() {
  if (S.outs.length < 2 || S.outs[S.out].look) return;
  S.base = lookNow();
  S.outs[S.out].look = S.base;
  syncOut();
}
/* 改回和别的版本共用一套。别的版本也都各有各的，就没有共用的那套了，留着现在的 */
function shareLook() {
  if (!S.outs[S.out]?.look) return;
  delete S.outs[S.out].look;
  if (S.base) wearLook(S.base);
  S.base = null;
}
