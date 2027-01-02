/* 风格：整首歌按哪一路来拍。先看歌词在说什么，挑最合的一种；不同的歌，去的地方、带的东西、颜色、字的写法都不一样。
   plan 怎么排：road 一路走过去的长卷，mural 一张大画，镜头在上面凑近、拉远；
   paper 能配哪几种颜色（skins.js），font 能配哪几款字（fonts.js），walls 大画能用哪几面墙，每首歌从里面定一样（skins.js 的 myLook）；
   backs 大画每一格后面垫什么（walls.js 的 BACKS，- 是不垫），轮着发，不会接连两句一样；views 垫实景时用哪几处，scraps 散在边上的碎纸；
   hour 平常是什么天色（land.js），也是每首歌定一样，sky 晚上换哪片天；
   places 常去的地方，props 带的东西，flora 点缀的花草，air 飘着的，star 时不时来串门的那一样，marks 随手画的线条（doodle.js），- 是不画；
   form 字爱怎么写（world.js 的 FORMS），like 歌词里有这些词就往这边靠。想加一种，照着写一条 */
const STYLES = [
  {
    id: 'travel',
    n: '远行',
    use: '流浪、公路、民谣',
    plan: 'road',
    paper: 'pop retro riso',
    font: '0 3',
    hour: 'day dusk dawn',
    places: 'road rail field hills savanna redrock bridge peaks desert greatwall farm autumn metro cape sunflower',
    props: 'car suitcase train horse bus motorcycle bike compass globe camera tent hat elephant giraffe zebra lion cow sheep bottle sneaker pig koala guitar mountain',
    flora: 'sunflower cactus dandelion poppy cosmos',
    air: 'eagle swallow hotairballoon plane crow',
    star: 'hotairballoon swallow plane',
    marks: '- ~ticks arrow star ~under sun - ~ring',
    form: { stand: 1.5, band: 1.2 },
    like: '远方 路 路上 公路 旅途 旅行 流浪 自由 出发 离开 走 火车 列车 车站 开车 远行 山 翻越 草原 风 大风 天涯 世界 方向 奔跑 沙漠 road roads highway ride drive train travel away run free freedom mountain mountains world miles journey country wild wind'
  },
  {
    id: 'sea',
    n: '海风',
    use: '海边、夏天、轻松',
    plan: 'road',
    paper: 'pop mint retro',
    font: '1 0 3',
    hour: 'day dusk',
    places: 'beach sea palms reef skyline bridge fuji cape',
    props: 'sailboat ship lighthouse whale dolphin turtle umbrella sunglasses pineapple icecream bottle flamingo parrot guitar lemon orange koi fish beer hat shell radio dog palm',
    flora: 'hibiscus shell starfish',
    air: 'gull balloon parrot',
    star: 'gull balloon parrot',
    marks: '- wave sun spiral ~under ~ticks - star',
    form: { side: 1.3, arc: 1.3 },
    like: '海 大海 海边 海风 海浪 沙滩 浪花 船 帆 岛 小岛 夏天 盛夏 阳光 晴天 鲸 鲸鱼 贝壳 灯塔 潮水 漂流 sea ocean beach wave waves sand summer sun sunshine island sail boat swim tide blue'
  },
  {
    id: 'city',
    n: '城市夜',
    use: '夜晚、孤单、慢摇',
    plan: 'road',
    paper: 'night riso velvet',
    font: '3 0',
    hour: 'night dusk',
    places: 'city harbour street canal skyline bridge metro cafe library lanternriver',
    props: 'taxi bus streetlight phonebooth telephone bulb headphones wineglass sneaker tv radio cat owl robot motorcycle umbrella beer coffee pigeon heels clock',
    flora: 'peony orchid lily',
    air: 'moth moon pigeon',
    star: 'moth moon bulb',
    marks: '- bolt star note ~under ~ring - spark',
    form: { plate: 1.4, side: 1.2 },
    like: '城市 夜 夜晚 深夜 今夜 今晚 街 街头 街角 霓虹 路灯 灯火 孤单 寂寞 一个人 失眠 凌晨 出租车 地铁 人海 人群 酒 醉 电话 手机 天台 city night nights tonight street streets lights neon alone lonely drunk phone call taxi midnight downtown'
  },
  {
    id: 'garden',
    n: '花园午后',
    use: '甜歌、恋爱、轻快',
    plan: 'road',
    paper: 'sweet mint pop',
    font: '1 2',
    hour: 'day',
    places: 'garden lawn tulips canola lavender sakura meadow cottages greenhouse sunflower cafe',
    props: 'peacock rabbit teacup teapot cake statue swan deer plate fan squirrel cat armchair strawberry cherry hummingbird ladybug bee snail pigeon lollipop cage orange perfume',
    flora: 'rose peony dahlia camellia hydrangea tulip daisy gerbera',
    air: 'butterfly bee hummingbird',
    star: 'butterfly hummingbird',
    marks: '- heart flower spark ~under ~ring - star',
    form: { band: 1.4, card: 1.3, arc: 1.2 },
    like: '喜欢 甜 甜蜜 心动 花 花开 花园 春天 可爱 宝贝 亲爱 亲爱的 微笑 笑 温柔 蝴蝶 告白 恋爱 约会 牵手 粉色 糖 浪漫 下午 love sweet baby honey darling flower flowers spring smile sugar cute kiss lover lovely garden'
  },
  {
    id: 'forest',
    n: '林间童话',
    use: '童谣、奇想、治愈',
    plan: 'road',
    paper: 'pop mint retro',
    font: '1 0 4',
    hour: 'dawn day grey',
    places: 'forest meadow autumn cottages hills lake bamboo greenhouse library northern',
    props: 'fox owl deer mushroom squirrel bear frog snail castle key door wolf teddy rabbit lantern crown candle book apple pumpkin turtle hat duck',
    flora: 'mushroom hydrangea iris clover ginkgo',
    air: 'ladybug dragonfly moth bird',
    star: 'lantern ladybug bird',
    marks: '- star flower spiral ~ticks moon - ~under',
    form: { plate: 1.3, top: 1.2 },
    like: '森林 树 树林 童话 城堡 精灵 魔法 秘密 迷路 小鹿 狐狸 兔子 故事 王子 公主 小孩 孩子 治愈 蘑菇 小熊 萤火虫 forest woods tree trees fairy fairytale magic secret story castle prince princess wolf fox child children'
  },
  {
    id: 'winter',
    n: '落雪',
    use: '冬天、思念、冷清',
    plan: 'road',
    paper: 'pop night mint',
    font: '2 3',
    hour: 'grey dawn dusk',
    places: 'snow snowpine ice peaks pinkpeaks fuji library northern',
    props: 'snowman penguin christmastree fox wolf swan candle bell house lantern hat bear deer train teacup streetlight door owl',
    flora: 'cherryblossom narcissus magnolia',
    air: 'feather crow',
    star: 'lantern feather',
    marks: '- snow star spark ~under - snow ~ring',
    form: { top: 1.3, side: 1.2 },
    like: '雪 下雪 雪花 大雪 冬天 冬季 寒冷 冷 冰 冰冷 圣诞 白色 北方 围巾 寒风 snow snowy winter cold ice frozen christmas white freeze'
  },
  {
    id: 'east',
    n: '江南',
    use: '古风、国风、戏腔',
    plan: 'road',
    paper: 'ink retro',
    font: '4 2',
    hour: 'grey dawn dusk',
    places: 'pavilion bamboo terrace lake fuji greatwall peaks sakura library lanternriver',
    props: 'crane koi lotus fan vase lantern umbrella teapot sword swan peacock bell horse sailboat pocketwatch turtle candle',
    flora: 'lotus peony cherryblossom orchid magnolia narcissus',
    air: 'swallow dragonfly crane lantern',
    star: 'lantern crane swallow',
    marks: '- ~ring wave ~under flower - spiral',
    form: { note: 1.5, band: 1.3, side: 1.2 },
    like: '江南 江湖 长安 烟雨 红尘 明月 青丝 剑 琴 墨 灯笼 古城 楼台 归来 故人 红颜 胭脂 梧桐 芳华 前世 今生 轮回 一曲 山河 天下 佳人 西楼 青衫 白衣 流年 桃花 梨花 落花 莲 断桥 千年 苍生 君 卿'
  },
  {
    id: 'dream',
    n: '梦境',
    use: '梦、星空、空灵',
    plan: 'road',
    paper: 'night sweet velvet',
    font: '2 1',
    hour: 'night dawn',
    sky: 'cosmos',
    places: 'clouds lake pinkpeaks sea reef lavender ice moonland library fair northern',
    props: 'whale jellyfish rocket hotairballoon globe bathtub sofa swan clock horse carousel angel eye hourglass umbrella boombox piano mirror robot dolphin star',
    flora: 'lily iris orchid cosmos',
    air: 'moon star cloud balloon jellyfish',
    star: 'moon hotairballoon jellyfish star',
    marks: '- star spiral moon spark - ~ring ~ticks',
    form: { arc: 1.5, top: 1.2 },
    like: '梦 做梦 梦里 梦境 梦见 星星 星空 银河 宇宙 月亮 月光 月球 飞 飞翔 云 天空 翅膀 流星 永恒 幻想 漂浮 灵魂 光年 太空 dream dreams dreaming star stars moon moonlight sky fly flying space universe heaven float galaxy cloud clouds angel'
  },
  {
    id: 'pop',
    n: '潮流墙面',
    use: '流行、自信、舞曲',
    plan: 'mural',
    paper: 'pop sweet mint riso',
    font: '0 1 3',
    walls: [
      ['plaster', '#f0b22e'],
      ['dots', '#f4a7b9', '#fff3e4'],
      ['check', '#8fd0c6', '#fbf4e2'],
      ['stripe', '#f7ead0', '#f08a5d'],
      ['stucco', '#5aa9c9'],
      ['grid', '#f6eeda', '#d4476f']
    ],
    backs: '- disc view halftone pair rays cloth burst arch rings',
    views: 'fair palms sunflower skyline clouds canola cafe greenhouse',
    scraps: '#star #tape',
    places: '',
    props: 'sunglasses lips heels cherry lemon strawberry banana lollipop burger pizza record boombox cat robot parrot flamingo dice football sneaker statue headphones eye peacock tv pineapple car skull hand ring teddy motorcycle',
    flora: 'hibiscus lily gerbera sunflower orange',
    air: 'butterfly balloon star',
    star: 'sunglasses lips butterfly cherry',
    marks: '- heart spark ~ticks ~under ~ring smile - star',
    form: { big: 1.7, arc: 1.5, plate: 1.1 },
    like: '酷 美 漂亮 闪耀 派对 跳舞 节奏 音乐 摇摆 性感 自信 女王 高跟鞋 口红 时髦 嗨 look hot sexy party dance dancing beat dj club queen boss fashion body girl girls boys fun crazy money pretty wanna gonna'
  },
  {
    id: 'memory',
    n: '旧相册',
    use: '回忆、老歌、抒情',
    plan: 'mural',
    paper: 'retro ink velvet',
    font: '2 4',
    walls: [
      ['wood', '#a98560'],
      ['kraft', '#c29a68'],
      ['damask', '#f3e2c4'],
      ['cork', '#c08a55'],
      ['grid', '#efe3c6', '#8a6a4a'],
      ['plaster', '#8f9a86']
    ],
    backs: '- view press torn view graph pair - arch cloth',
    views: 'library rail classroom cottages street sea autumn canal metro',
    scraps: '#stamp #clip #tape',
    places: '',
    props: 'envelope camera pocketwatch clock typewriter radio gramophone book key frame card telephone hourglass candle piano violin train tv lock bulb bike house coin perfume mirror teacup scissors suitcase sailboat phonebooth vase',
    flora: 'rose dahlia ginkgo peony dandelion',
    air: 'butterfly feather moth swallow',
    star: 'pocketwatch envelope key feather',
    marks: '- ~under arrow ~ring star - spiral heart',
    form: { note: 1.5, plate: 1.3, card: 1.2, letter: 1.8 },
    like: '回忆 记得 从前 往事 曾经 过去 那年 当年 旧 老 照片 信 时光 岁月 青春 忘记 怀念 想念 思念 故乡 小时候 昨天 后来 当初 remember memory memories yesterday old letter photograph photo back time years ago once used nostalgia forget'
  },
  {
    id: 'heart',
    n: '心事',
    use: '伤感、虐恋、暗黑',
    plan: 'mural',
    paper: 'velvet night riso',
    font: '2 3',
    walls: [
      ['stucco', '#17352f'],
      ['curtain', '#e6c6c0'],
      ['damask', '#9fb0b8'],
      ['plaster', '#5a1f2b'],
      ['brick', '#4a5578', '#343c58'],
      ['stucco', '#c9b8a8']
    ],
    backs: '- view arch - torn rings view disc pair',
    views: 'cape sea library forest clouds lake sakura snow pinkpeaks',
    scraps: '#clip',
    places: '',
    props: 'rose skull eye hand cage hourglass candle mirror ring statue swan crow wineglass perfume scissors angel sword lock lips key frame card moon bottle violin column mask heels snail clock',
    flora: 'rose poppy lily orchid magnolia iris',
    air: 'moth butterfly crow feather',
    star: 'moth rose ring feather',
    marks: '- heart ~ring ~under spiral - bolt spark',
    form: { side: 1.3, band: 1.3, plate: 1.2, card: 1.2 },
    like: '心 爱 爱情 爱过 痛 疼 眼泪 泪 哭 伤 伤心 心碎 分手 离别 再见 错过 后悔 遗憾 孤独 沉默 谎言 背叛 伤口 放手 命运 黑暗 灵魂 heart hearts hurt pain tears cry crying broken goodbye sorry leave left lost lie lies soul death die bleed scar blue fate'
  },
  {
    id: 'show',
    n: '马戏团',
    use: '舞台、热闹、节庆',
    plan: 'road',
    paper: 'pop retro sweet',
    font: '0 1',
    hour: 'dusk night',
    places: 'stage stadium street skyline lawn palms fair',
    props: 'carousel ferriswheel balloon tiger lion crown trophy tophat mask drum sax mic guitar piano elephant flamingo cake dice card robot fire bell parrot zebra gramophone icecream',
    flora: 'dahlia gerbera peony',
    air: 'balloon star parrot hotairballoon',
    star: 'balloon hotairballoon parrot',
    marks: '- star note ~ticks spark ~under - crown',
    form: { balloons: 1.8, big: 1.3, band: 1.2 },
    like: '舞台 唱 唱歌 歌 掌声 演出 灯光 表演 狂欢 庆祝 生日 快乐 开心 节日 烟火 烟花 冠军 国王 主角 热闹 小丑 show stage sing singing song music celebrate birthday happy holiday king champion fireworks circus clap everybody tonight'
  },
  {
    id: 'home',
    n: '寻常日子',
    use: '校园、童年、家常',
    plan: 'road',
    paper: 'sweet pop mint',
    font: '1 4',
    hour: 'day dusk',
    places: 'room cottages stadium farm lawn street canola classroom cafe library sunflower',
    props: 'teddy bike dog cat duck football icecream tv armchair sofa house book apple pumpkin burger pizza coffee window bathtub rooster pig dress scissors clock umbrella banana bulb mic',
    flora: 'daisy tulip gerbera sunflower clover',
    air: 'swallow balloon bird',
    star: 'bird balloon',
    marks: '- smile heart ~under star sun - ~ticks',
    form: { plate: 1.3, side: 1.2, balloons: 1.2 },
    like: '家 回家 妈妈 爸爸 外婆 奶奶 爷爷 童年 校园 学校 教室 同学 毕业 操场 放学 课本 早餐 晚饭 厨房 生活 日子 平凡 陪 陪伴 朋友 窗 窗外 咖啡 猫 狗 单车 home house mama mother mom father dad school friend friends kitchen morning coffee everyday life simple'
  },
  {
    id: 'loud',
    n: '街头号外',
    use: '说唱、摇滚、愤怒',
    plan: 'mural',
    paper: 'news riso pop',
    font: '0 3',
    walls: [
      ['brick', '#d8cfbb', '#a69c88'],
      ['press', '#e9dfc8'],
      ['plaster', '#a83524'],
      ['brick', '#a8482f', '#5e2a1e'],
      ['stripe', '#e9b92f', '#f3e3b4'],
      ['kraft', '#b99264']
    ],
    backs: '- burst press halftone view - torn disc pair rays graph',
    views: 'metro city street redrock fair stadium harbour stage',
    scraps: '#clip #tape #star #arrow',
    places: '',
    props: 'boxingglove skull fire tiger coin dice crown car wolf crow sneaker boombox mic motorcycle mask hand eye robot sword statue football beer trophy lion rocket cow horse headphones bell',
    flora: 'poppy dahlia',
    air: 'crow eagle star',
    star: 'crow crown skull coin',
    marks: '- bolt cross ~ticks crown ~under - arrow star',
    form: { big: 1.8, plate: 1.4, letter: 1.1 },
    like: '钱 战 战斗 打 冲 疯 疯狂 火 燃烧 炸 愤怒 王 兄弟 街头 说唱 狠 拼 命 血 敌人 规则 反抗 怒吼 不服 money fight fire burn kill gun rock rage power hustle bad real street king run boss war blood enemy devil hell fuck shit'
  }
];
const styleBy = id => STYLES.find(s => s.id === id) || STYLES[0],
  styleNow = () => styleBy(S.style);
/* 唱到的是心情，没有东西可贴时，想得到什么就贴什么：[词, 照片] */
const FEEL = [
  ['想你 想念 思念 惦记 牵挂 miss missing', 'telephone envelope moon'],
  ['爱 喜欢 心动 love loving loved adore', 'rose ring swan lips'],
  ['孤单 孤独 寂寞 一个人 独自 alone lonely', 'armchair streetlight owl crow'],
  ['等 等待 等你 wait waiting', 'clock pocketwatch hourglass armchair'],
  ['时间 时光 永远 一生 岁月 time forever always never', 'hourglass pocketwatch clock'],
  ['离开 再见 告别 走了 分开 goodbye leave leaving gone', 'suitcase train door'],
  ['哭 眼泪 流泪 难过 伤心 tears cry sad', 'eye umbrella bottle'],
  ['笑 快乐 开心 幸福 happy smile laugh', 'balloon cake icecream sunflower'],
  ['听 声音 安静 沉默 listen hear sound quiet', 'headphones radio gramophone shell'],
  ['说 告诉 话 承诺 谎言 say said tell talk speak words', 'mic telephone lips mask'],
  ['看 看见 遇见 眼前 see look looking watch', 'eye camera sunglasses mirror'],
  ['记得 忘记 忘了 回忆 remember forget', 'camera frame book key'],
  ['手 牵手 放手 握 hold hand hands touch', 'hand ring'],
  ['命运 运气 选择 赌 fate luck choose chance', 'card dice coin'],
  ['累 疲惫 慢 tired slow', 'snail sofa bathtub'],
  ['勇敢 坚强 不怕 brave strong fear afraid', 'lion boxingglove sword'],
  ['自由 free freedom', 'cage bird balloon horse'],
  ['世界 world', 'globe'],
  ['路 走 远方 way walk far', 'compass sneaker bike'],
  ['疯狂 疯 crazy mad wild', 'tiger skull robot'],
  ['完美 漂亮 美丽 beautiful perfect pretty', 'peacock statue fan vase'],
  ['希望 愿望 相信 hope wish believe', 'star candle dandelion angel']
].map(([w, p]) => [new Set(w.split(' ')), p.split(' ')]);
/* 一组组词，查一句里有哪些：英文按整个词，中文按分词。返回 { 词, 哪几组有它 } */
function groupsIn(groups) {
  const M = new Map();
  groups.forEach((ws, i) => ws.forEach(w => M.set(w, [...(M.get(w) || []), i])));
  const zh = [...M.keys()].filter(isC),
    book = bookOf([['', '', null, zh.join(' ')]], 3);
  return l => {
    const R = zhFind(l, book).map(h => h.w);
    for (const w of toks(l)) if (M.has(bare(w.w))) R.push(bare(w.w));
    return R.map(w => [w, M.get(w)]);
  };
}
const feels = groupsIn(FEEL.map(f => [...f[0]])),
  likesOf = groupsIn(STYLES.map(s => s.like.split(' ')));
/* 这一句的心情能想到什么 */
const feelIn = l => [...new Set(feels(l).flatMap(([, A]) => A.flatMap(i => FEEL[i][1])))].filter(hasCut);
/* 歌词和每种风格有多合，从最合的排起 */
function rankStyles(text) {
  const V = STYLES.map(() => 0),
    L = text.split('\n').filter(s => s.trim()),
    seen = new Map(),
    own = STYLES.map(s => [new Set((s.props + ' ' + s.air).split(' ')), new Set(s.places.split(' '))]),
    /* 好几家都有的，分到每家就少 */
    share = (k, id, v) => {
      const A = own.flatMap((o, i) => (o[k].has(id) ? [i] : []));
      for (const i of A) V[i] += v / A.length;
    };
  for (const l of L)
    for (const [w, A] of likesOf(l)) {
      /* 同一个词唱很多遍，越往后越不加分 */
      const n = seen.get(w) || 0;
      seen.set(w, n + 1);
      for (const i of A) V[i] += 1 / (1 + n);
    }
  for (const l of [...new Set(L)].slice(0, 80)) {
    for (const q of thingsIn(l, '', toks(l))) share(0, q.id, 1.2);
    for (const [id, v] of Object.entries(placesIn(l))) share(1, id, 0.5 * v);
  }
  /* 差不多合的，按歌词本身定，免得情歌全都一个样 */
  const sd = hashOf(text.slice(0, 400));
  return STYLES.map((s, i) => [s.id, V[i] + 0.9 * rnd(sd + i * 13)])
    .sort((a, b) => b[1] - a[1])
    .map(r => r[0]);
}
