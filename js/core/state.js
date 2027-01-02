/* 项目数据。
   歌和歌词：file 歌曲文件名，text 贴进来的整篇歌词，zhAs 双语歌词里的中文行算什么（tr 译文，sung 也是唱的，空着就自己判断），ttl 歌名，sub 歌手，endt 片尾那句话，
   seg 只做这首歌的哪一段 { a, b }，空着就是整首，下面所有时间都从 a 算起；full 只做一段时，原来贴的整首歌词，loose 歌词还是整首的、没听出这一段是哪几句；off 整首歌词提前或延后几秒，est 每个字的时间还是估的，tune 等着在后台听一遍来对准，baked 时间都写死了没有
   lines 每句：text 原文，tr 译文，t 开始时间，wt 每个词的时间，e 手动指定的结束时间，br 自己定的换行，sec 第几段，cho 是不是副歌，
     at 在哪儿唱（places.js 里的编号，或者自己的照片、视频），icon 贴哪张照片，also 后面几样换成了什么 { 第几样: 照片 }，shot 字怎么放，act 字和图怎么互动，swap 哪个字换成哪张照片 { w 第几个词, at 第几个字母, n 几个, ch 原来的字, id 照片 }，pos 在画面上挪过的位置；
     fix 人确认过，weak 没听清，heard 听准了的，hear 没对上时听到的字，wrote 是补上的、还没核对过，low 听写时没把握的字 { 第几个词: 备选的字 }
   draft 歌词是听写出来的、还没校对完；miss 听到在唱、歌词里却没有的地方，见 song/compare.js：{ a, b 从几秒到几秒, n 听到几个字, p 多大把握, L 该补的句子, no 人说过不是歌词 }
   样子：style 哪种风格（styles.js），paper 哪种颜色（skins.js），空着就用这种风格自己的；mode 字怎么放，新项目用 word；空着是拼在画里，word 唱一个词添一个词，拼成一句，sub 底部字幕，ktv 双行；
   face 第几款字体，空着按风格配，size 字有多大，trOn 要不要译文，pen 要不要手绘线条，vary 同一句再唱到要不要换个画面，hero 贯穿整首歌的主角是哪张照片，空着就按歌词挑，none 是不要，seed 一首歌一个数，定下同一种风格里用哪几样，换一批就加一，mine 抠好的自己的照片
   成片：ratio 画幅，clip 只导出哪一段，film 歌是从哪段视频里来的；
   outs 同一首歌存了哪几个成片版本，各记各的画幅、片段和样子，out 现在是第几个，见 flow/outs.js；
   name 项目名，空着就用歌名；demo 是示例 */
const blank = () => ({
  file: '',
  text: '',
  zhAs: '',
  ttl: '',
  sub: '',
  endt: '谢谢收听',
  seg: null,
  full: '',
  loose: false,
  off: 0,
  est: false,
  tune: false,
  baked: false,
  lines: [],
  draft: false,
  miss: [],
  mode: 'word',
  style: '',
  paper: '',
  face: null,
  size: 1,
  trOn: true,
  pen: true,
  play: true,
  vary: true,
  seed: 0,
  hero: '',
  mine: [],
  ratio: 'h',
  clip: null,
  film: '',
  outs: [],
  out: 0,
  name: '',
  demo: false
});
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
