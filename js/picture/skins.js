/* 颜色。同一首歌从头到尾只用一种，照片、实景、纸和字才像出自一个人的手。
   pic 贴纸调成什么颜色，back 实景调成什么颜色，wash 再蒙一层 [颜色, 多浓, 怎么混]，dots 印成报纸那样的网点；
   rim 剪纸的白边；cut 剪出来的大字轮着用的几对颜色 [字, 重点字]，浅色的字自动配深色的边；stand 立在地上的字；ink 写在纸上的字 [平常, 重点]；
   paper 纸的颜色，band 缎带的颜色，plate 牌子 [底, 字]，前一种平常用，后一种给重点词 */
const SKINS = {
  pop: {
    n: '缤纷',
    pic: '',
    back: 'saturate(.92)',
    rim: '#f6f1e4',
    cut: [
      ['#c8322b', '#22305e'],
      ['#fbf1d9', '#ffcf4a'],
      ['#22305e', '#c8322b']
    ],
    stand: '#f8efd9',
    ink: ['#26211f', '#c8322b'],
    paper: '#f6eedb',
    band: '#c8322b',
    plate: [
      ['#f8f0dd', '#26211f'],
      ['#c8322b', '#fff4dd']
    ]
  },
  retro: {
    n: '复古',
    pic: 'sepia(.45) saturate(.72) contrast(1.04)',
    back: 'sepia(.5) saturate(.72) contrast(.96) brightness(1.03)',
    wash: ['#d9a860', 0.16, 'multiply'],
    rim: '#f1e6cc',
    cut: [
      ['#8f2c1b', '#2f4a3c'],
      ['#f6e9cd', '#f0bb52'],
      ['#2f4a3c', '#a23a22']
    ],
    stand: '#f3e6c8',
    ink: ['#3a2a20', '#a23a22'],
    paper: '#eee0c0',
    band: '#8f2c1b',
    plate: [
      ['#f1e4c6', '#3a2a20'],
      ['#2f4a3c', '#f6e9cd']
    ]
  },
  news: {
    n: '黑白报纸',
    pic: 'grayscale(1) contrast(1.15)',
    back: 'grayscale(1) contrast(1.12) brightness(1.06)',
    wash: ['#ece5d3', 1, 'multiply'],
    dots: 1,
    rim: '#f6f1e4',
    cut: [
      ['#1d1a19', '#c5261d'],
      ['#c5261d', '#1d1a19'],
      ['#f8f2e2', '#ff4a38']
    ],
    stand: '#f8f2e2',
    ink: ['#1d1a19', '#c5261d'],
    paper: '#f0e9d8',
    band: '#c5261d',
    plate: [
      ['#f6efdf', '#1d1a19'],
      ['#c5261d', '#fff6e6']
    ]
  },
  night: {
    n: '深夜',
    pic: 'brightness(.86) contrast(1.06) saturate(.95)',
    back: 'contrast(1.06) saturate(.88)',
    wash: ['#3a4fa6', 0.16, 'multiply'],
    rim: '#e9e6ea',
    cut: [
      ['#ffe6a6', '#ff9db4'],
      ['#f4f0ff', '#ffd25c'],
      ['#ffc4cf', '#fff0c8']
    ],
    stand: '#f1ecdf',
    ink: ['#23243f', '#a82f57'],
    paper: '#e6e0d6',
    band: '#8b2450',
    plate: [
      ['#ece6da', '#23243f'],
      ['#8b2450', '#ffeccb']
    ]
  },
  ink: {
    n: '水墨',
    pic: 'saturate(.62) contrast(1.02)',
    back: 'saturate(.32) contrast(.94) brightness(1.08)',
    wash: ['#d8cfb4', 0.3, 'multiply'],
    rim: '#f3ecda',
    cut: [
      ['#2b3a3a', '#a8322a'],
      ['#f6efdc', '#f0c46a'],
      ['#a8322a', '#2b3a3a']
    ],
    stand: '#f3ecda',
    ink: ['#2a2a28', '#a8322a'],
    paper: '#f1e8d2',
    band: '#a8322a',
    plate: [
      ['#f3ecda', '#2a2a28'],
      ['#a8322a', '#f8efdb']
    ]
  },
  velvet: {
    n: '丝绒',
    pic: 'contrast(1.06) saturate(.88) brightness(.97)',
    back: 'brightness(.8) contrast(1.08) saturate(.7)',
    wash: ['#3d6b5c', 0.22, 'multiply'],
    rim: '#d8b878',
    cut: [
      ['#a5263a', '#f0c36a'],
      ['#f4e6c8', '#e8909a'],
      ['#f0c36a', '#f7efdd']
    ],
    stand: '#f4e6c8',
    ink: ['#2b1a1c', '#a5263a'],
    paper: '#efdfbd',
    band: '#7c1a2c',
    plate: [
      ['#efe0be', '#2b1a1c'],
      ['#7c1a2c', '#f6dfae']
    ]
  },
  sweet: {
    n: '奶油',
    pic: 'brightness(1.06) saturate(.92)',
    back: 'brightness(1.13) saturate(.7) contrast(.9)',
    wash: ['#ffc9d6', 0.26, 'soft-light'],
    rim: '#fffaf3',
    cut: [
      ['#d4476f', '#4a77c4'],
      ['#fffaf0', '#ffe07a'],
      ['#4a77c4', '#d4476f']
    ],
    stand: '#fffaf0',
    ink: ['#5b4050', '#d4476f'],
    paper: '#fffaf0',
    band: '#e5708f',
    plate: [
      ['#fffaf0', '#5b4050'],
      ['#e5708f', '#fffaf0']
    ]
  },
  mint: {
    n: '薄荷',
    pic: 'saturate(.9) brightness(1.02)',
    back: 'saturate(.74) brightness(1.06)',
    wash: ['#a8dcc8', 0.3, 'multiply'],
    rim: '#f8f8ef',
    cut: [
      ['#1f6f6b', '#e2574c'],
      ['#fff8e6', '#ffd166'],
      ['#e2574c', '#1f6f6b']
    ],
    stand: '#fbf7e8',
    ink: ['#1f3b3a', '#e2574c'],
    paper: '#f5f4e6',
    band: '#1f6f6b',
    plate: [
      ['#fbf9ec', '#1f3b3a'],
      ['#e2574c', '#fff8e6']
    ]
  },
  /* duo 只用几种油墨印，每样 [暗处, 亮处]：pic 照片，sky 天，land 实景，一处地方挑一种，连着走过去颜色会变 */
  riso: {
    n: '套色印刷',
    pic: 'grayscale(1) contrast(1.3) brightness(1.08)',
    back: 'grayscale(1) contrast(1.15) brightness(1.12)',
    duo: {
      pic: ['#1f3f9e', '#fbf3df'],
      sky: ['#f2a7a0', '#fdf6e6'],
      land: [
        ['#e8506e', '#fbe6d6'],
        ['#2f8f86', '#f3f0d8'],
        ['#dd8f1f', '#fdf0cf']
      ]
    },
    rim: '#fbf3df',
    cut: [
      ['#1f3f9e', '#e8506e'],
      ['#fbf3df', '#ffd84f'],
      ['#e8506e', '#1f3f9e']
    ],
    stand: '#fbf3df',
    ink: ['#1a2b66', '#e8506e'],
    paper: '#fbf3df',
    band: '#1f3f9e',
    plate: [
      ['#fbf3df', '#1a2b66'],
      ['#e8506e', '#fff8e8']
    ]
  }
};
/* 同一种风格，不同的歌也不一样：颜色、字体、天色、墙从这种风格能用的几样里挑。看的是 S.seed，新歌进来时按歌词定好（flow/look.js），
   以后改字不会变，“换一批”加一，几样轮着换 */
const lookOf = id => {
    const K = styleBy(id),
      n = S.seed,
      of = (A, k) => A[k % A.length];
    return {
      paper: of(K.paper.split(' '), n),
      font: +of(K.font.split(' '), n >> 1),
      hour: of((K.hour || 'day').split(' '), n + Math.floor(n / 6)),
      wall: K.walls && of(K.walls, n + Math.floor(n / K.walls.length))
    };
  },
  myLook = () => lookOf(S.style),
  paperNow = () => (SKINS[S.paper] ? S.paper : myLook().paper),
  skinNow = () => SKINS[paperNow()];
