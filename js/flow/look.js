/* 整首歌穿哪一套模板。新放的歌先按歌词推荐一套；分好段、认出副歌之后，主歌副歌再各就各位。
   中间要是自己改过样子，就不再动它 */
let worn = '';
function putOn(id) {
  const T = TEMPLATES.find(t => t.id === id);
  if (T) dressUp(S, fullSet(T));
  else undress(S);
  S.tpl = T ? id : '';
  worn = S.baked ? '' : lookOf(S);
}
const suggestNow = () =>
  S.film && S.lines.some(x => x.bg === S.film) ? 'film' : suggest(S.lines, bpmNow(), MEDIA[S.cover] ? 'cover' : 'dusk');
bus.on('settled', () => {
  if (worn && lookOf(S) === worn) putOn(S.tpl);
  worn = '';
});
