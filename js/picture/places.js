/* 实景：每一段歌词在哪儿唱。照片在 lib/places/，一个地方一个文件，要用时才载入；尺寸写在 lib/places.js。
   [编号, 叫什么, 英文词, 中文词, 长在跟前的花草, 远处的摆设, 天上飘的, 别的]。别的：front 跟前接哪里的地，不写就是它自己的；
   lie 怎么接进画里，panel 一面墙，grove 一片林子，up 在天上，down 在水下；lit 晚上拍的，不用再压暗；dark 那里总是黑夜 */
const PLACES = Object.fromEntries(
  [
    ['garden', '花园', 'garden gardens park backyard', '花园 公园 庭院 院子 后院', 'gerbera dahlia rose peony camellia hydrangea tulip daisy', 'statue streetlight squirrel rabbit', 'butterfly hummingbird bee', { front: 'lawn' }],
    ['lawn', '草坪', 'lawn palace mansion', '草坪 草地 庄园 下午', 'daisy dandelion cosmos gerbera', 'statue horse deer tent', 'hotairballoon butterfly'],
    ['field', '旷野', 'field fields wild plain prairie valley earth wind', '旷野 田野 原野 荒野 草原 远方 风 大风 牧场', 'dandelion cosmos sunflower poppy', 'horse cow sheep elephant giraffe zebra', 'eagle hotairballoon swallow'],
    ['hills', '青山', 'hill hills green', '山坡 青山 山谷 故乡 家乡 山川 山河', 'daisy clover cosmos dandelion', 'sheep cow house horse', 'swallow eagle hotairballoon', { front: 'lawn' }],
    ['farm', '农场', 'farm barn country countryside', '农场 乡下 乡间 村庄 田间 丰收', 'sunflower daisy poppy', 'cow sheep rooster pig house', 'crow swallow', { front: 'field' }],
    ['tulips', '花田', 'flower flowers bloom blooming blossom blossoms tulip tulips petals petal', '花 花朵 花田 花海 花开 鲜花 盛开 花瓣', 'tulip sunflower poppy', 'rabbit crane deer', 'butterfly bee hotairballoon', { front: 'lawn' }],
    ['canola', '油菜花田', 'spring yellow golden', '春天 春 油菜花 金黄 麦田 麦浪', 'sunflower gerbera daisy', 'bike horse house', 'bee butterfly swallow sun', { front: 'lawn' }],
    ['lavender', '薰衣草田', 'lavender purple violet', '薰衣草 紫色 浪漫', 'iris lily hydrangea', 'bike armchair rabbit', 'butterfly moth hotairballoon', { front: 'lawn' }],
    ['sakura', '樱花树下', 'cherry sakura', '樱花 桃花 梨花 落花 花雨 花落 树下', 'cherryblossom peony magnolia', 'bike deer rabbit', 'butterfly swallow', { front: 'lawn' }],
    ['meadow', '雾中草地', 'meadow mist', '迷雾 野花 雾气', 'iris lily daisy poppy cosmos', 'deer sheep rabbit fox', 'butterfly dragonfly swallow moth'],
    ['autumn', '秋林', 'autumn fall leaves leaf', '秋天 秋风 秋 落叶 枫叶 黄叶 银杏 十月', 'ginkgo dahlia pumpkin', 'deer squirrel fox bike', 'crow swallow', { front: 'field' }],
    ['forest', '树林', 'forest woods wood tree trees path lost', '森林 树林 树 大树 迷路 迷失 小路 秘密 躲藏 深林', 'mushroom camellia hydrangea', 'fox deer bear owl squirrel', 'moth ladybug', { front: 'lawn', lie: 'grove' }],
    ['bamboo', '竹林', 'bamboo', '竹林 竹 青竹 幽静 江湖', 'orchid lotus lily', 'crane rabbit', 'dragonfly swallow', { front: 'lawn', lie: 'grove' }],
    ['pavilion', '园林', 'pavilion', '江南 亭 亭台 楼阁 古城 古镇 烟雨 红楼 长安 佳人 庭前', 'lotus orchid peony', 'crane swan vase', 'swallow dragonfly lantern', { front: 'sea' }],
    ['terrace', '梯田', 'terrace rice', '梯田 稻田 稻香 稻 秋收', 'poppy ginkgo', 'cow duck crane', 'swallow dragonfly', { front: 'field' }],
    ['greatwall', '长城', 'wall empire', '长城 江山 天下 英雄 烽火 战场 城墙', 'dandelion cactus', 'horse eagle', 'eagle crow', { front: 'field' }],
    ['lake', '湖边', 'lake river stream pond reflection calm', '湖 湖面 湖水 河 河流 小溪 倒影 平静', 'iris lotus lily', 'swan duck sailboat deer', 'eagle dragonfly', { front: 'lawn' }],
    ['fuji', '雪山下的湖', 'fuji', '富士山 湖畔 远山', 'cherryblossom lotus', 'swan sailboat crane', 'swallow crane', { front: 'sea' }],
    ['peaks', '雪山', 'mountain mountains summit peak everest climb', '雪山 山 高山 群山 山顶 山峰 攀登 翻越 翻山越岭', 'dandelion cosmos', 'deer horse tent bear', 'eagle hotairballoon', { front: 'field' }],
    ['pinkpeaks', '晚霞里的山', 'pink', '余晖 霞光 粉色', 'poppy peony', 'horse deer wolf', 'eagle hotairballoon', { front: 'desert' }],
    ['beach', '海滩', 'beach sand shore coast holiday vacation island', '海滩 沙滩 海边 海岸 岸边 假期 小岛 沙', 'shell starfish hibiscus pineapple', 'umbrella sailboat palm', 'gull balloon sun'],
    ['palms', '椰林海滩', 'palm palms tropical paradise summer', '椰林 热带 夏天 盛夏 仲夏 暑假 海岛', 'hibiscus shell starfish', 'umbrella sailboat flamingo', 'gull parrot sun', { front: 'beach' }],
    ['sea', '大海', 'sea ocean wave waves sail sailing tide drift seagull seagulls', '大海 海 看海 望海 听海 海洋 海浪 波浪 浪花 潮水 航行 海风 海面 水面 海鸥 小船 帆船 漂流 帆', 'shell hibiscus starfish turtle', 'sailboat ship lighthouse whale', 'gull', { front: 'beach' }],
    ['reef', '海底', 'deep underwater drown drowning', '海底 深海 水底 潜水 沉没 沉入 窒息 溺水', 'starfish shell', 'turtle', 'jellyfish fish koi dolphin', { lie: 'down' }],
    ['bridge', '大桥', 'bridge bay', '桥 大桥 桥上 对岸 彼岸 跨过', 'shell poppy', 'sailboat ship lighthouse', 'gull', { front: 'beach' }],
    ['skyline', '海湾城市', 'downtown skyline', '城市 都市 码头 渡口 港口', 'hydrangea peony', 'ship sailboat taxi', 'gull pigeon plane', { front: 'street' }],
    ['road', '公路', 'road roads highway drive driving ride', '公路 路 路上 一路 开车 远行 出发 离开 流浪 远走 旅途 旅行 方向 前方', 'cactus poppy', 'car bus motorcycle horse', 'eagle crow plane', { front: 'field' }],
    ['rail', '铁轨', 'rail railway railroad train trains station leave leaving', '火车 列车 车站 站台 铁轨 月台 高铁 末班车 等待 等你 来不及 终点', 'daisy dandelion poppy', 'train suitcase', 'swallow pigeon', { front: 'field' }],
    ['desert', '沙漠', 'desert dry thirsty heat', '沙漠 干涸 口渴 炎热 荒凉 烈日 尘埃 风沙', 'cactus', 'skull tent horse', 'eagle crow sun'],
    ['redrock', '红岩', 'canyon rock rocks stone burn burning fire flame flames', '岩石 石头 峡谷 燃烧 火 火焰 烈火 滚烫 热血', 'cactus poppy', 'wolf skull horse', 'eagle crow', { front: 'redrock' }],
    ['savanna', '大草原', 'savanna safari jungle africa', '丛林 野性 狂野', 'sunflower poppy', 'lion elephant giraffe zebra', 'eagle crow sun', { front: 'field' }],
    ['snow', '雪地', 'snow snowy winter cold', '雪 下雪 雪花 大雪 冬天 冬季 寒冬 白雪 雪地 寒冷', '', 'snowman penguin deer fox', 'feather'],
    ['snowpine', '雪林', 'frozen', '冰雪 圣诞 圣诞节 北国 北方', '', 'christmastree deer fox bear', 'crow', { front: 'snow' }],
    ['ice', '冰原', 'ice icy glacier', '冰 冰山 冰川 结冰 南极 北极', '', 'penguin bear', 'gull', { front: 'snow' }],
    ['street', '街上', 'street streets walk walking crowd corner neighborhood', '街 街上 街头 街道 路口 人群 人海 走过 散步 小巷 巷子 转角 楼下', 'hydrangea peony', 'streetlight taxi bike phonebooth', 'pigeon balloon'],
    ['canal', '老城', 'town canal old', '老城 老街 旧街 雨巷', 'tulip hydrangea', 'bike streetlight', 'pigeon umbrella', { front: 'street' }],
    ['cottages', '小屋', 'house home homes door', '家 回家 小屋 屋檐 门前 老家 家门 邻居', 'rose hydrangea daisy', 'bike cat dog house', 'swallow balloon', { front: 'lawn' }],
    ['city', '城市夜晚', 'city tonight club party', '霓虹 灯火 高楼 天台 派对 不夜城 楼顶', 'peony orchid', 'taxi streetlight', 'moon plane', { front: 'street', lit: 1 }],
    ['harbour', '夜里的江边', 'harbour harbor lights neon', '江边 外滩 上海 黄浦江 夜色 灯光', 'peony', 'streetlight ship taxi', 'moon balloon', { front: 'street', lit: 1 }],
    ['stadium', '操场', 'school stadium game run running playground', '操场 校园 学校 青春 同学 毕业 看台 奔跑 球场 少年', 'daisy dandelion', 'football bike', 'swallow balloon plane', { front: 'lawn' }],
    ['stage', '舞台', 'stage sing singing sang song songs music dance dancing show band', '舞台 唱 唱歌 歌 歌声 情歌 音乐 跳舞 舞 旋律 演出 表演 掌声 观众 演唱会 乐队 谢幕 唱着', 'rose peony', 'piano mic drum', 'star balloon', { lie: 'panel' }],
    ['room', '房间', 'room bed bedroom window sleep pillow tv sofa inside', '房间 床 床边 枕头 睡 睡着 醒来 窗 窗外 窗前 窗台 电视 沙发 屋里 客厅 被窝 厨房', 'tulip hydrangea', 'armchair window tv clock', 'butterfly bulb', { lie: 'panel' }],
    ['classroom', '教室', 'classroom class teacher lesson exam', '教室 黑板 同桌 课桌 上课 下课 讲台 考试', 'daisy sunflower', 'globe book', 'swallow butterfly', { front: 'room', lie: 'panel' }],
    ['cafe', '咖啡馆', 'cafe coffee bar restaurant diner', '咖啡 咖啡馆 咖啡店 餐厅 酒馆 酒吧 买醉 杯子', 'tulip rose', 'coffee wineglass', 'bulb', { front: 'room', lie: 'panel' }],
    ['library', '书架', 'library book books page pages read letter letters', '图书馆 书店 书 书架 翻书 书页 日记 信 情书 诗', 'rose dandelion', 'typewriter book candle', 'feather bulb moth', { front: 'room', lie: 'panel' }],
    ['greenhouse', '温室', 'greenhouse plants leaves', '温室 雨林 藤蔓 绿叶 植物 枝叶', 'hibiscus orchid lily iris', 'parrot frog', 'butterfly dragonfly hummingbird', { front: 'lawn', lie: 'panel' }],
    ['metro', '地铁站', 'subway metro underground tunnel', '地铁 地铁站 隧道 末班地铁 人潮', 'peony', 'suitcase clock', 'pigeon', { front: 'street', lie: 'panel' }],
    ['cape', '海角', 'cliff cape tower rocks edge', '悬崖 海角 天涯海角 礁石 灯塔 尽头 古堡', 'poppy dandelion', 'lighthouse sailboat', 'gull eagle', { front: 'field' }],
    ['sunflower', '向日葵田', 'sunflower sunflowers', '向日葵 葵花 花海里 朝阳', 'sunflower daisy gerbera', 'bike', 'bee butterfly', { front: 'tulips' }],
    ['fair', '游乐园', 'ferris carnival fair circus amusement playground', '游乐园 摩天轮 乐园 过山车 旋转木马 马戏团 嘉年华', 'gerbera dahlia', 'carousel balloon icecream', 'balloon hotairballoon', { front: 'lawn', lie: 'panel' }],
    ['moonland', '月球', 'planet space lunar mars astronaut gravity', '月球 太空 星球 外太空 火星 登月 宇航员 引力', '', 'rocket robot', 'star', { dark: 1 }],
    ['northern', '极光下的雪林', 'aurora northern polar', '极光 极夜 极地 雪夜', '', 'wolf bear tent', 'star owl', { lie: 'panel', lit: 1, soil: 0.25 }],
    ['lanternriver', '水乡夜市', 'lanterns market', '水乡 夜市 灯会 元宵 集市 赶集 花灯 河灯', 'peony lotus', 'lantern umbrella', 'lantern moth', { front: 'street', lie: 'panel', lit: 1 }],
    ['clouds', '云上', 'cloud clouds fly flying flew wing wings heaven high float floating', '飞 飞翔 飞行 云 白云 云端 云海 翅膀 飞过 飘 飘浮 坠落 天堂 天使 高处 自由落体', '', 'hotairballoon', 'plane cloud swallow balloon', { lie: 'up' }]
  ].map(([id, n, en, zh, near, mid, air, more]) => [id, { n, en: new Set(en.split(' ')), zh, near, mid, air, ...more }])
);
const PLACE_LIST = Object.entries(PLACES),
  PLACE_BOOK = bookOf(
    PLACE_LIST.map(([id, p]) => [id, p.n, null, p.zh]),
    3
  ),
  /* 不是地名、只是让人想到那里的词。同一句里还有真的地方，听地方的 */
  SOFT = new Set(
    '远方 风 大风 下午 走过 散步 人海 家 回家 一路 出发 离开 流浪 远走 方向 前方 等待 等你 来不及 终点 平静 秘密 躲藏 迷失 沉没 沉入 窒息 青春 少年 英雄 天下 飞 飘 坠落 高处 自由落体 睡 睡着 醒来 唱 唱着 唱歌 歌 火 燃烧 热血 春 秋 浪漫 sing singing sang song songs music dance dancing show home homes door fly flying flew high lost path wild earth wind fall leave leaving run running game lights tonight old deep cold burn burning fire flame flames drift calm read sleep inside space green yellow golden spring walk walking drive ride party'.split(' ')
  ),
  ids = s => (s || '').split(' ').filter(hasCut);
