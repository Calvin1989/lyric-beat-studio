/* 整首歌的样子有哪几项。换样子、存版本都按这一份来；译文、片尾文字这些跟着歌走，不在里面 */
const LOOK_KEYS = ['style', 'paper', 'mode', 'face', 'size'];
/* 换一种风格，颜色回到这种风格自己的 */
const putOn = (P, id) => Object.assign(P, { style: id, paper: '' }),
  /* 按歌词从最合的排起 */
  rankNow = () => rankStyles([S.ttl, ...S.lines.map(x => x.text + ' ' + (x.tr || ''))].join('\n'));
