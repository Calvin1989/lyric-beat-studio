/* 项目数据。outs 同一首歌存了哪几个成片版本，每个记着画幅、片段、平台参考，样子和别人不同的还有自己的 look；base 是大家共用的那套样子，平时空着，见 flow/wear.js；out 现在用的是第几个。zhAs 双语歌词里的中文行算什么：tr 译文，sung 也是唱的，空着就自己判断。lines 里每句：text 原文，tr 译文，t 开始时间，wt 每个词的时间，e 手动指定的结束时间，sec 第几段，style 单独指定的画面。
   name 项目名，空着就用歌名；tpl 用的哪套模板；est 每个字的时间还是估的，没按人声对过；mode 歌词怎么放；pics 小图案的画法；ink 自己定的字色 c、描边色 o、描边粗细 w、大小 s、底框颜色 b、底框多浓 d；trC 译文的颜色，空着就跟字一样；down 人指定的第一拍在第几秒；fade 只导出一段时声音淡入 a 秒、淡出 z 秒；spec 频谱，bar 进度条，deco 这两样的颜色；logo 水印；cover 专辑封面是哪张图，none 是不要；
   draft 歌词是听写出来的、还没校对完，这时每句的 low 记着哪几个字没把握：{ 第几个词: 备选的字 }；
   miss 听到在唱、歌词里却没有的地方，见 song/compare.js：{ a, b 从几秒到几秒, n 听到几个字, p 多大把握, L 该补的句子, no 人说过不是歌词 }；
     每句的 hear 是没对上时听到的字，wrote 是补上的、还没核对过；
   plain 只看成片：旁边只有选样子和导出，编辑用的都收着；
   seg 只做这首歌的哪一段 { a, b }，空着就是整首，下面所有时间都从 a 算起；full 只做一段时，原来贴的整首歌词 */
const blank = () => ({
  lines: [],
  text: '',
  zhAs: '',
  ttl: '',
  sub: '',
  card: 'plain',
  gap: '',
  endt: '谢谢收听',
  style: 'auto',
  ratio: 'h',
  safe: '',
  film: '',
  trOn: true,
  trS: 1,
  trC: '',
  own: null,
  snap: false,
  ear: true,
  off: 0,
  ripple: false,
  preview: true,
  seed: 0,
  fseed: 0,
  theme: '',
  font: null,
  zh: 0,
  boost: 'mid',
  blend: true,
  cut: '',
  burst: true,
  voice: 'soft',
  seal: '',
  dim: 0.45,
  blur: 0,
  clip: null,
  outs: [],
  out: 0,
  base: null,
  who: [
    { n: '第一人', c: '#3d8bff' },
    { n: '第二人', c: '#ff5c93' },
    { n: '合唱', c: '#ffb01f' }
  ],
  bpm: null,
  shift: 0,
  down: null,
  icons: true,
  pics: '',
  moves: true,
  file: '',
  est: false,
  name: '',
  tpl: '',
  mode: '',
  ink: { c: '', o: '', w: 0.1, s: 1, b: '', d: 0.5 },
  fade: { a: 0.12, z: 0.9 },
  spec: '',
  bar: '',
  deco: '#ffffff',
  cover: '',
  seg: null,
  full: '',
  draft: false,
  miss: [],
  plain: false,
  logo: { t: '', img: '', at: 'rt', o: 0.75, s: 1 },
  demo: false
});
/* 旧项目没有这些花样，打开后保持原来的样子，不替人改 */
const oldLook = d => {
  if (!d.lines || !d.lines.length) return d;
  if (!('card' in d)) d = { ...d, card: 'box' };
  if ('blend' in d) return d;
  return {
    ...d,
    blend: false,
    cut: 'basic',
    burst: false,
    voice: 'off',
    lines: d.lines.map(x => (x && x.bg ? { ...x, pan: 'push' } : x))
  };
};
/* 项目叫什么：自己起的名、歌名、文件名，有哪个用哪个 */
const nameOf = d => d.name || d.ttl || (d.file || '').replace(/\.[^.]+$/, '') || '没有名字';
let S = blank(),
  sel = -1,
  show = [],
  busy = false,
  tap = null,
  working = false;
/* sel 选中的句子；show 排好时间、正在显示的句子；busy 正在导出；working 正在识别；tap 正在跟着点 */
/* 换掉上面这些值一律走这里。别的文件只能读，不能直接改，出了问题只用查这一处 */
const setState = s => (S = s),
  setSel = i => (sel = i),
  setShow = a => (show = a),
  setBusy = v => (busy = v),
  setTap = v => (tap = v),
  setWorking = v => (working = v);
