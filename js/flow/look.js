/* 整首歌的样子有哪几项。换样子、存版本都按这一份来；译文、片尾文字这些跟着歌走，不在里面 */
const LOOK_KEYS = ['style', 'paper', 'mode', 'face', 'size', 'pen', 'play', 'vary'];
/* 换一种风格，颜色回到这种风格自己的 */
const putOn = (P, id) => Object.assign(P, { style: id, paper: '' }),
  /* 按歌词从最合的排起 */
  rankNow = () => rankStyles([S.ttl, ...S.lines.map(x => x.text + ' ' + (x.tr || ''))].join('\n')),
  /* 新歌进来挑好风格。这种风格里用哪种颜色、哪面墙，按歌词定，所以两首伤感的歌也不一样 */
  firstLook = style => {
    putOn(S, style || rankNow()[0]);
    if (!style || !S.seed) S.seed = 1 + (hashOf(S.lines.map(x => x.text).join('\n')) % 9973);
  };
