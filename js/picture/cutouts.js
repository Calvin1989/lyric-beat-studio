/* 抠好的照片：哪个词用哪张、要用时才载入、加上白边和影子变成贴纸。
   照片在 lib/cutouts/，一样东西一个文件；有哪些、各多大写在 lib/cutouts.js。这里没有的东西，写了词也会自动跳过 */
/* [照片, 叫什么, 类型, 英文, 中文]。类型：a 飘着、飞着的，o 圆的（能顶替字母 O），空着就是站在地上的 */
const THINGS = [
  ['lion', '狮子', '', /^lions?$/, '狮子 雄狮'],
  ['tiger', '老虎', '', /^tigers?$/, '老虎 猛虎'],
  ['wolf', '狼', '', /^(wolf|wolves)$/, '狼 野狼 狼群 孤狼'],
  ['fox', '狐狸', '', /^fox(es)?$/, '狐狸'],
  ['cat', '猫', '', /^(cats?|kitt(y|en)\w*|meow)$/, '猫 猫咪 小猫 黑猫 白猫 流浪猫 野猫'],
  ['dog', '狗', '', /^(dogs?|pupp(y|ies))$/, '狗 小狗 狗狗 流浪狗 忠犬'],
  ['horse', '马', '', /^(horses?|pony|ponies)$/, '马 白马 骏马 野马 战马 骑马 马儿'],
  ['cow', '牛', '', /^(cows?|bulls?)$/, '牛 奶牛 老牛 水牛'],
  ['sheep', '羊', '', /^(sheep|lambs?|goats?)$/, '羊 绵羊 羊群 小羊 山羊'],
  ['pig', '猪', '', /^(pigs?|piggy)$/, '猪 小猪'],
  ['rabbit', '兔子', '', /^(rabbits?|bunny|bunnies)$/, '兔子 小白兔 玉兔 兔'],
  ['squirrel', '松鼠', '', /^squirrels?$/, '松鼠'],
  ['deer', '鹿', '', /^deers?$/, '鹿 小鹿 麋鹿 驯鹿'],
  ['elephant', '大象', '', /^elephants?$/, '大象 象群'],
  ['giraffe', '长颈鹿', '', /^giraffes?$/, '长颈鹿'],
  ['zebra', '斑马', '', /^zebras?$/, '斑马'],
  ['bear', '熊', '', /^bears?$/, '熊 大熊 北极熊'],
  ['koala', '考拉', '', /^koalas?$/, '考拉'],
  ['rooster', '公鸡', '', /^(roosters?|chickens?|hens?)$/, '公鸡 鸡 母鸡 小鸡'],
  ['duck', '鸭子', '', /^ducks?$/, '鸭子 小鸭 鸭 小黄鸭'],
  ['penguin', '企鹅', '', /^penguins?$/, '企鹅'],
  ['peacock', '孔雀', '', /^peacocks?$/, '孔雀'],
  ['flamingo', '火烈鸟', '', /^flamingos?$/, '火烈鸟'],
  ['swan', '天鹅', '', /^swans?$/, '天鹅'],
  ['crane', '鹤', '', /^cranes?$/, '仙鹤 鹤 白鹤'],
  ['owl', '猫头鹰', '', /^owls?$/, '猫头鹰'],
  ['parrot', '鹦鹉', '', /^parrots?$/, '鹦鹉'],
  ['eagle', '鹰', 'a', /^(eagles?|hawks?)$/, '鹰 雄鹰 老鹰 苍鹰'],
  ['gull', '海鸥', 'a', /^(seagulls?|gulls?)$/, '海鸥'],
  ['bird', '小鸟', '', /^(birds?|birdie)$/, '鸟 飞鸟 小鸟 候鸟 鸟儿 知更鸟 青鸟 麻雀 大雁'],
  ['feather', '羽毛', 'a', /^feathers?$/, '羽毛 羽翼'],
  ['crow', '乌鸦', '', /^(crows?|ravens?)$/, '乌鸦'],
  ['pigeon', '鸽子', '', /^(pigeons?|doves?)$/, '鸽子 白鸽'],
  ['swallow', '燕子', '', /^swallows$/, '燕子'],
  ['hummingbird', '蜂鸟', 'a', /^hummingbirds?$/, '蜂鸟'],
  ['butterfly', '蝴蝶', 'a', /^butterfl(y|ies)$/, '蝴蝶 化蝶 蝶'],
  ['moth', '飞蛾', 'a', /^moths?$/, '飞蛾 扑火'],
  ['bee', '蜜蜂', 'a', /^(bees?|honey)$/, '蜜蜂'],
  ['ladybug', '瓢虫', 'a', /^ladybugs?$/, '瓢虫'],
  ['dragonfly', '蜻蜓', 'a', /^dragonfl(y|ies)$/, '蜻蜓'],
  ['snail', '蜗牛', '', /^snails?$/, '蜗牛'],
  ['frog', '青蛙', '', /^frogs?$/, '青蛙 蛙声'],
  ['turtle', '乌龟', '', /^(turtles?|tortoises?)$/, '乌龟 海龟'],
  ['whale', '鲸鱼', '', /^whales?$/, '鲸鱼 鲸 蓝鲸 鲸落'],
  ['dolphin', '海豚', 'a', /^dolphins?$/, '海豚'],
  ['fish', '鱼', 'a', /^fish(es)?$/, '鱼 小鱼 鱼儿 游鱼'],
  ['koi', '锦鲤', 'a', /^koi$/, '锦鲤 金鱼 鲤鱼'],
  ['jellyfish', '水母', 'a', /^jellyfish$/, '水母'],
  ['starfish', '海星', 'o', /^starfish$/, '海星'],
  ['shell', '贝壳', '', /^(sea)?shells?$/, '贝壳 海螺'],
  ['rose', '玫瑰', 'o', /^(roses?|love[sdr]?|lovers?|romance|valentine)$/, '玫瑰 玫瑰花 红玫瑰 白玫瑰 爱情 爱 我爱你 爱你 恋爱 相爱'],
  ['sunflower', '向日葵', 'o', /^sunflowers?$/, '向日葵'],
  ['tulip', '郁金香', '', /^tulips?$/, '郁金香'],
  ['lily', '百合', 'a', /^lil(y|ies)$/, '百合 百合花'],
  ['lotus', '莲花', 'a', /^(lotus|waterlily)$/, '莲花 荷花 莲 荷塘'],
  ['daisy', '雏菊', 'o', /^dais(y|ies)$/, '雏菊 野花 小花'],
  ['poppy', '虞美人', 'a', /^popp(y|ies)$/, '罂粟 虞美人'],
  ['iris', '鸢尾', 'a', /^irises$/, '鸢尾 鸢尾花'],
  ['hibiscus', '木槿', 'o', /^hibiscus$/, '木槿 扶桑'],
  ['dandelion', '蒲公英', 'o', /^dandelions?$/, '蒲公英'],
  ['orchid', '兰花', 'a', /^orchids?$/, '兰花 幽兰'],
  ['dahlia', '大丽花', 'o', /^dahlias?$/, '大丽花'],
  ['magnolia', '玉兰', 'a', /^magnolias?$/, '玉兰 玉兰花'],
  ['peony', '牡丹', 'o', /^peon(y|ies)$/, '牡丹 芍药'],
  ['camellia', '山茶', 'o', /^camellias?$/, '山茶 山茶花'],
  ['cherryblossom', '樱花', 'a', /^blossoms?$/, '樱花 桃花 梨花 杏花 梅花 花瓣 落花'],
  ['gerbera', '非洲菊', 'o', /^(flowers?|bloom\w*)$/, '花 花朵 鲜花 花开 花儿 繁花 盛开 太阳花'],
  ['hydrangea', '绣球花', 'o', /^hydrangeas?$/, '绣球 绣球花'],
  ['cosmos', '波斯菊', 'o', /^cosmos$/, '波斯菊 格桑花'],
  ['narcissus', '水仙', 'a', /^(daffodils?|narcissus)$/, '水仙'],
  ['ginkgo', '银杏', 'a', /^(ginkgo|autumn|leaf|leaves)$/, '银杏 黄叶 秋叶 落叶 树叶 叶子 秋天 秋风'],
  ['clover', '三叶草', 'a', /^clovers?$/, '四叶草 幸运草 三叶草'],
  ['cactus', '仙人掌', '', /^(cactus|cacti)$/, '仙人掌'],
  ['mushroom', '蘑菇', '', /^mushrooms?$/, '蘑菇'],
  ['palm', '椰子树', '', /^palms?$/, '椰子树 椰树 棕榈 椰林'],
  ['orange', '橙子', 'o', /^oranges?$/, '橙子 橘子 橘 橙'],
  ['apple', '苹果', 'o', /^apples?$/, '苹果'],
  ['pumpkin', '南瓜', 'o', /^pumpkins?$/, '南瓜'],
  ['cloud', '云', 'a', /^clouds?$/, '云 白云 云朵 乌云 云海 彩云'],
  ['moon', '月亮', 'o', /^(moon\w*|lunar)$/, '月亮 月光 明月 月 弯月 满月 圆月 月色 月下 残月'],
  ['sun', '太阳', 'o', /^(sun|sunshine|sunlight|sunny)$/, '太阳 阳光 日出 烈日 暖阳 朝阳'],
  ['star', '星星', 'o', /^stars?$/, '星星 星 星光 繁星'],
  ['mountain', '山', '', /^(mountains?|hills?|everest)$/, '山 高山 大山 群山 雪山 青山 山顶 山峰 山川 远山'],
  ['snowman', '雪人', '', /^snowm[ae]n$/, '雪人'],
  ['umbrella', '伞', 'a', /^umbrellas?$/, '伞 雨伞 撑伞 打伞 伞下'],
  ['clock', '钟', 'o', /^(clocks?|o'?clock|alarm)$/, '钟 时钟 闹钟 钟表 钟声 时针 分针 秒针'],
  ['pocketwatch', '怀表', 'a', /^watch(es)?$/, '怀表 手表'],
  ['hourglass', '沙漏', '', /^hourglass$/, '沙漏'],
  ['key', '钥匙', 'a', /^keys?$/, '钥匙'],
  ['lock', '锁', 'a', /^(locks?|locked)$/, '锁 上锁 锁住'],
  ['door', '门', '', /^(doors?|doorway)$/, '门 大门 房门 敲门 开门 关门 门口'],
  ['window', '窗', '', /^windows?$/, '窗 窗外 窗前 窗户 窗边 窗台 窗口'],
  ['envelope', '信', 'a', /^(letters?|envelopes?|mail|mailbox)$/, '封信 信 情书 信封 书信 来信 写信 信纸 邮筒 信箱 邮局'],
  ['telephone', '电话', '', /^(telephones?|hotline|phones?|cellphone|text|texting)$/, '电话 来电 电话亭 手机 短信 微信 未接来电'],
  ['camera', '相机', 'a', /^(cameras?|photos?|photographs?|pictures?)$/, '相机 照片 拍照 相片 合照 镜头 胶卷'],
  ['tv', '电视', '', /^(tv|television|movies?|cinema)$/, '电视 电视机 电影 电影院'],
  ['radio', '收音机', '', /^radios?$/, '收音机 电台 广播'],
  ['mic', '话筒', 'a', /^(mic|microphones?|sing|singing|sang|song|songs)$/, '话筒 麦克风 唱歌 歌唱 唱 歌声 情歌 唱着'],
  ['guitar', '吉他', '', /^guitars?$/, '吉他 琴弦 木吉他'],
  ['piano', '钢琴', '', /^pianos?$/, '钢琴 琴键'],
  ['violin', '小提琴', '', /^(violins?|fiddle)$/, '小提琴 提琴'],
  ['drum', '鼓', '', /^(drums?|drummer|beat|beats)$/, '鼓 鼓点 打鼓 鼓声'],
  ['sax', '萨克斯', '', /^(sax|saxophone|trumpets?|horns?)$/, '萨克斯 小号 喇叭'],
  ['gramophone', '留声机', '', /^(gramophone|phonograph)$/, '留声机'],
  ['record', '唱片', 'o', /^(records?|vinyl)$/, '唱片 黑胶'],
  ['headphones', '耳机', 'a', /^(headphones?|earphones?)$/, '耳机'],
  ['boombox', '录音机', '', /^(boombox|stereo|cassettes?|mixtape|tape)$/, '录音机 音响 磁带 卡带'],
  ['car', '汽车', '', /^(cars?|drive|driving|drove|cadillac|automobile)$/, '车 汽车 开车 跑车 轿车 车窗 后座 副驾驶'],
  ['taxi', '出租车', '', /^(taxis?|cabs?)$/, '出租车 的士 打车'],
  ['bus', '公交车', '', /^(bus(es)?|trams?)$/, '公交车 公车 巴士 末班车 电车'],
  ['train', '火车', '', /^(trains?|railway|railroad|locomotive|station)$/, '火车 列车 车站 站台 铁轨 月台 高铁 地铁'],
  ['bike', '自行车', '', /^(bikes?|bicycles?)$/, '自行车 单车 脚踏车 骑车'],
  ['motorcycle', '摩托车', '', /^(motorcycles?|motorbikes?)$/, '摩托车 机车 摩托'],
  ['plane', '飞机', 'a', /^(planes?|airplanes?|jets?|flight|airport)$/, '飞机 航班 机场 客机'],
  ['rocket', '火箭', 'a', /^(rockets?|spaceship|astronauts?|spaceman|space)$/, '火箭 飞船 宇航员 太空 宇宙'],
  ['hotairballoon', '热气球', 'a', /^hotairballoon$/, '热气球'],
  ['sailboat', '帆船', '', /^(sail|sails|sailing|sailboats?|boats?)$/, '帆船 船 小船 孤舟 扬帆 帆 航行'],
  ['ship', '轮船', '', /^ships?$/, '轮船 渡轮 巨轮'],
  ['lighthouse', '灯塔', '', /^lighthouses?$/, '灯塔'],
  ['ferriswheel', '摩天轮', '', /^ferris$/, '摩天轮 游乐场 游乐园'],
  ['carousel', '旋转木马', '', /^carousel$/, '旋转木马 木马 摇摇马'],
  ['balloon', '气球', 'a', /^balloons?$/, '气球'],
  ['lantern', '灯笼', 'a', /^lanterns?$/, '灯笼 花灯 孔明灯'],
  ['candle', '蜡烛', '', /^candles?$/, '蜡烛 烛光 烛火'],
  ['bulb', '灯泡', 'a', /^(bulbs?|lights?|lamp)$/, '灯 灯泡 灯光 开灯 关灯 灯火 台灯'],
  ['streetlight', '路灯', '', /^streetlights?$/, '路灯 街灯'],
  ['fire', '火', '', /^(fires?|flames?|burn\w*|blaze)$/, '火 火焰 燃烧 篝火 烈火 火光 点燃 燃'],
  ['coffee', '咖啡', '', /^(coffee|espresso|latte)$/, '咖啡'],
  ['teacup', '茶', '', /^teas?$/, '茶 热茶 清茶 茶杯'],
  ['teapot', '茶壶', '', /^teapots?$/, '茶壶 一壶'],
  ['wineglass', '酒杯', '', /^(wine|glass|glasses of wine|champagne|whiskey|drinks?|drunk)$/, '酒 红酒 酒杯 喝酒 干杯 举杯 醉 烈酒 美酒'],
  ['beer', '啤酒', '', /^beers?$/, '啤酒'],
  ['bottle', '瓶子', '', /^bottles?$/, '瓶子 酒瓶 漂流瓶'],
  ['cake', '蛋糕', '', /^(cakes?|birthday)$/, '蛋糕 生日 生日蛋糕'],
  ['icecream', '冰淇淋', '', /^(icecream|popsicle)$/, '冰淇淋 雪糕 冰棍'],
  ['lollipop', '棒棒糖', 'a', /^(lollipops?|candy|candies|sugar|sweets)$/, '棒棒糖 糖果 糖 软糖'],
  ['burger', '汉堡', '', /^(burgers?|hamburgers?)$/, '汉堡'],
  ['pizza', '披萨', 'o', /^pizza$/, '披萨'],
  ['strawberry', '草莓', 'a', /^strawberr(y|ies)$/, '草莓'],
  ['cherry', '樱桃', 'a', /^cherr(y|ies)$/, '樱桃'],
  ['banana', '香蕉', '', /^bananas?$/, '香蕉'],
  ['pineapple', '菠萝', '', /^pineapples?$/, '菠萝'],
  ['suitcase', '行李箱', '', /^(suitcases?|luggage|baggage|backpacks?|schoolbag)$/, '行李箱 行李 箱子 皮箱 书包 背包 行囊'],
  ['globe', '地球', 'o', /^(globe|world|earth|planet)$/, '地球 世界 全世界 地球仪'],
  ['compass', '指南针', 'o', /^compass$/, '指南针 罗盘'],
  ['crown', '王冠', 'a', /^(crowns?|king|queen|throne)$/, '王冠 皇冠 国王 女王'],
  ['ring', '戒指', 'o', /^(rings?|married|marry|wedding|bride|diamonds?|jewels?)$/, '戒指 钻戒 婚戒 结婚 嫁给 求婚 钻石 宝石'],
  ['coin', '硬币', 'o', /^(coins?|gold|golden|penny|pennies|dime|money|cash|dollars?|bills|rich)$/, '硬币 金币 黄金 钱 钞票 金钱 有钱 赚钱'],
  ['trophy', '奖杯', '', /^(trophy|champions?|winner)$/, '奖杯 冠军'],
  ['dice', '骰子', 'a', /^(dice|gamble|bet)$/, '骰子 赌 赌注'],
  ['teddy', '小熊', '', /^(teddy|toys?|dolls?)$/, '玩具熊 小熊 布偶 玩具 娃娃 洋娃娃'],
  ['robot', '机器人', '', /^(robots?|machines?)$/, '机器人 机器'],
  ['mask', '面具', 'a', /^masks?$/, '面具 假面 伪装'],
  ['tophat', '礼帽', 'a', /^(magic|magician)$/, '礼帽 魔术 魔法'],
  ['hat', '帽子', 'a', /^hats?$/, '帽子 草帽'],
  ['sneaker', '球鞋', 'a', /^(sneakers?|shoes?)$/, '球鞋 鞋 鞋子 帆布鞋 运动鞋'],
  ['dress', '裙子', '', /^(dress(es)?|skirt|gown)$/, '裙子 裙摆 长裙 连衣裙 嫁衣 婚纱'],
  ['sunglasses', '墨镜', 'a', /^(sunglasses|shades|eyeglasses|spectacles)$/, '墨镜 太阳镜 眼镜'],
  ['perfume', '香水', '', /^perfumes?$/, '香水'],
  ['mirror', '镜子', '', /^mirrors?$/, '镜子 镜中 镜子里'],
  ['armchair', '椅子', '', /^(chairs?|armchair|seat)$/, '椅子 座位 长椅'],
  ['sofa', '沙发', '', /^(sofas?|couch)$/, '沙发 床边'],
  ['bathtub', '浴缸', '', /^(bathtub|shower)$/, '浴缸'],
  ['typewriter', '打字机', '', /^typewriter$/, '打字机'],
  ['book', '书', '', /^(books?|novel|page|pages|diary|story|stories)$/, '书 日记 书本 诗集 小说 书页 故事'],
  ['scissors', '剪刀', 'a', /^scissors$/, '剪刀'],
  ['bell', '铃铛', 'a', /^bells?$/, '铃铛 铃声 钟楼 风铃'],
  ['pistol', '手枪', 'a', /^(guns?|pistols?|shoot\w*|shot|shots|bang|bullets?|trigger)$/, '手枪 枪 子弹 开枪 扳机 枪声 枪口'],
  ['sword', '剑', 'a', /^(swords?|blade|knife)$/, '剑 刀 刀剑 宝剑'],
  ['skull', '骷髅', 'o', /^(skulls?|skeleton)$/, '骷髅'],
  ['eye', '眼睛', 'o', /^(eyes?|eyed|stare|staring)$/, '眼睛 眼 双眼 眼神 眼眸 目光 眼里 瞳孔'],
  ['lips', '嘴唇', 'a', /^(lips?|kiss\w*|mouth|lipsticks?)$/, '嘴唇 唇 吻 亲吻 热吻 拥吻 嘴角 口红'],
  ['statue', '雕像', '', /^(statues?|sculpture)$/, '雕像 雕塑 石像'],
  ['angel', '天使', '', /^(angels?|heaven|cupid)$/, '天使 天堂 丘比特'],
  ['football', '足球', 'o', /^(football|soccer)$/, '足球 世界杯'],
  ['boxingglove', '拳击手套', 'a', /^(boxing|punch|fight\w*)$/, '拳击 拳头 出拳'],
  ['tent', '帐篷', '', /^tents?$/, '帐篷 露营'],
  ['house', '房子', '', /^(houses?|home|homes|roof)$/, '房子 家 屋顶 回家 老家 小屋 房间 屋檐'],
  ['castle', '城堡', '', /^(castles?|palace|kingdom)$/, '城堡 宫殿'],
  ['phonebooth', '电话亭', '', /^booth$/, '公用电话'],
  ['christmastree', '圣诞树', '', /^christmas$/, '圣诞树 圣诞 圣诞节'],
  ['card', '纸牌', 'a', /^(cards?|poker|spades?|ace|queen)$/, '纸牌 扑克 扑克牌 底牌 摊牌 一张牌'],
  ['fan', '扇子', 'a', /^fans?$/, '扇子 折扇 纸扇 团扇 羽扇'],
  ['frame', '相框', '', /^frames?$/, '相框 画框 遗照'],
  ['cage', '鸟笼', '', /^(cages?|caged|prison)$/, '鸟笼 笼子 牢笼 囚笼'],
  ['plate', '盘子', 'o', /^(plates?|dish|dishes|dinner)$/, '盘子 碟子 晚餐'],
  ['column', '石柱', '', /^(columns?|pillars?|temple)$/, '石柱 柱子 神殿 废墟'],
  ['hand', '手', 'a', /^(hands?|fingers?|hold|holding|touch)$/, '手 双手 手心 手掌 牵手 牵着 指尖 握紧 放手 十指'],
  ['vase', '花瓶', '', /^vases?$/, '花瓶 青花瓷 青花 瓷器'],
  ['lemon', '柠檬', 'o', /^(lemons?|limes?|lemonade|sour)$/, '柠檬 酸涩 柠檬水'],
  ['heels', '高跟鞋', '', /^heels$/, '高跟鞋 舞鞋']
];
/* 词没写在上面、但 meaning.js 认得的，借一样合适的：左边是 WORDS 里的名字 */
const BY_WORD = {
  heart: 'rose strawberry cherry ring',
  crack: 'dandelion poppy skull',
  star: 'star',
  meteor: 'star rocket',
  flower: 'gerbera daisy cosmos poppy',
  bouquet: 'rose peony tulip',
  leaf: 'ginkgo',
  tree: 'palm',
  bird: 'bird swallow gull',
  sprout: 'clover dandelion tulip',
  drop: 'umbrella cloud',
  flake: 'snowman penguin',
  cry: 'eye cloud',
  eye: 'eye',
  dream: 'moon cloud jellyfish',
  sleep: 'moon owl',
  wind: 'dandelion',
  wave: 'sailboat shell whale gull',
  sunset: 'sun',
  rainbow: 'umbrella balloon',
  feather: 'feather swan',
  lips: 'lips rose',
  hand: 'hand',
  hug: 'teddy swan hand',
  pray: 'angel candle statue',
  baby: 'teddy duck rabbit',
  ghost: 'skull moth',
  cap: 'book',
  city: 'streetlight taxi',
  road: 'car suitcase bike',
  bridge: 'car bike',
  calendar: 'clock hourglass',
  hourglass: 'hourglass pocketwatch',
  clock: 'clock pocketwatch hourglass',
  game: 'dice robot',
  party: 'balloon cake',
  spark: 'bulb candle',
  firework: 'balloon',
  bulb: 'bulb candle lantern',
  film: 'camera tv',
  note: 'record guitar gramophone mic',
  shoe: 'sneaker',
  foot: 'sneaker',
  bag: 'suitcase',
  map: 'globe compass',
  ticket: 'suitcase train',
  glass: 'wineglass bottle beer',
  cup: 'coffee teacup',
  bowl: 'plate teapot',
  kite: 'hotairballoon balloon',
  tea: 'teacup teapot',
  gem: 'ring',
  strong: 'boxingglove lion',
  boxing: 'boxingglove',
  angry: 'fire tiger',
  bomb: 'fire',
  chair: 'armchair sofa',
  sofa: 'sofa armchair',
  planet: 'globe moon',
  island: 'palm shell',
  metro: 'train',
  message: 'envelope',
  signal: 'radio',
  battery: 'bulb'
};
/* 自己的照片在 MEDIA 里的编号 */
const ownPic = id => /^m\w{5,}$/.test(id || '') && !Object.hasOwn(CUTOUTS, id);
const THING = Object.fromEntries(THINGS.map(([id, n, k], i) => [id, { n, k, i }])),
  THING_BOOK = bookOf(THINGS, 4),
  hasCut = id => Object.hasOwn(CUTOUTS, id) && Object.hasOwn(THING, id);
/* 这一句唱到了哪些有照片的东西，按可靠程度排：[{ id, wi 对着第几个词, n 这个词有几个字, tr 是不是从译文里看出来的 }]。一个词只配一样 */
function thingsIn(text, tr, W, seed = 0) {
  const R = [],
    add = (id, wi, v, n = 1, tr = 0) => !R.some(q => q.wi === wi || q.id === id) && R.push({ id, wi, v, n, tr });
  W.forEach((w, wi) => {
    const b = bare(w.w);
    if (b) for (const r of THINGS) if (r[3].test(b) && hasCut(r[0])) add(r[0], wi, 3);
  });
  for (const h of zhFind(text, THING_BOOK)) if (hasCut(THINGS[h.k][0])) add(THINGS[h.k][0], wordAt(W, h.at), 3, h.w.length);
  if (tr && !R.length) for (const h of zhFind(tr, THING_BOOK)) if (hasCut(THINGS[h.k][0])) add(THINGS[h.k][0], Math.floor((h.at / tr.length) * W.length), 2, 1, 1);
  /* 已经有正好是它的照片，就不再掺相近的 */
  for (const q of R.length ? [] : picsIn(text, tr, W)) {
    const A = (BY_WORD[WORDS[q.k][0]] || WORDS[q.k][0]).split(' ').filter(hasCut);
    let n = q.n || 1;
    while (W[q.wi + n]?.gl) n++;
    if (A.length) add(A[Math.floor(rnd(seed + q.wi) * A.length)], q.wi, q.v / 3, n, q.tr);
  }
  return R.sort((a, b) => b.v - a.v);
}
/* 载入 lib 里某个文件夹的图，照片和实景都用它。返回一个函数：要哪样就载哪样，载过的不再载；图放进 into，没到之前是空的 */
const loader = (dir, box, into) => {
  const jobs = {};
  return id =>
    (jobs[id] ??= (async () => {
      try {
        await addScript(`lib/${dir}/${id}.js`);
        const A = window[box][id];
        delete window[box][id];
        into[id] = await Promise.all(
          A.map(async u => {
            const i = new Image();
            i.src = u;
            await i.decode();
            return i;
          })
        );
        paint();
      } catch (e) {
        console.warn('图没有载入', dir, id, e);
        /* 断网时先不放，连上了下一次还能再试 */
        setTimeout(() => delete jobs[id], 4000);
      }
    })());
};
const CUT = {},
  needCut = loader('cutouts', 'CUT_IN', CUT);
/* 人给这一句挑的照片写成 c:cat:1，是猫的第二张；不写第几张就是第一张 */
const pickOf = v => {
    const m = /^c:(\w+)(?::(\d+))?$/.exec(v || '');
    return m && hasCut(m[1]) ? { id: m[1], n: +(m[2] || 0) % CUTOUTS[m[1]].length, wi: -1 } : null;
  };
/* 加白边和影子，做成贴纸。p 是 { id, n 第几张 }，h 多高。返回画布，四周留了 pad 那么宽的空 */
const stickers = poolOf(60),
  /* 刚才那一帧缺了哪几张，画小图的等它们到了再画一次 */
  lacks = [];
/* 印成报纸那样的网点。就地改这块画布 */
function inkDots(x, w, h, d) {
  const q = x.getImageData(0, 0, w, h),
    D = q.data,
    k = Math.PI / d;
  for (let y = 0, i = 0; y < h; y++)
    for (let X = 0; X < w; X++, i += 4) {
      if (!D[i + 3]) continue;
      const l = (D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11) / 255,
        s = (Math.sin((X + y) * k * 0.7071) * Math.sin((X - y) * k * 0.7071) + 1) / 2,
        v = clamp((l * 1.15 - 0.08 + (s - 0.5) * 0.85 - 0.5) * 3 + 0.5) * 0.72 + l * 0.28;
      D[i] = 26 + v * 220;
      D[i + 1] = 23 + v * 214;
      D[i + 2] = 22 + v * 198;
    }
  x.putImageData(q, 0, 0);
}
function stickerOf(p, h) {
  const own = !hasCut(p.id),
    m = own ? MEDIA[p.id] : CUT[p.id] && CUT[p.id][p.n % CUT[p.id].length];
  if (!m) {
    if (!own && !pen.warm) lacks.push(needCut(p.id));
    if (pen.warm) pen.warm.left = true;
    return null;
  }
  /* 只做几档大小，差不多高的共用一张；镜头站远了看，用小的那档就够 */
  const want = h * (pen.far || 1);
  let H = 64;
  while (H < want) H = Math.round(H * 1.36);
  const K = skinNow(),
    c = make_(stickers, [p.id, p.n % 97, H, K.n].join('|'), () => cutSticker(p, m, own, H, K), q => areaOf(q.c));
  if (c) c.k = h / H;
  return c;
}
function cutSticker(p, m, own, H, K) {
  const img = own ? pic(m) : m,
    w0 = own ? m.w : img.width,
    h0 = own ? m.h : img.height,
    W = (w0 * H) / h0,
    rim = Math.max(3, Math.min(13, H * 0.02)),
    pad = Math.ceil(rim * 2.6 + H * 0.03),
    mk_ = dots => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(W + pad * 2);
      c.height = Math.ceil(H + pad * 2);
      return [c, c.getContext('2d', { willReadFrequently: !!dots })];
    },
    [a, x] = mk_(),
    [b, y] = mk_(K.dots),
    [d, z] = mk_(),
    s = H + p.n * 7;
  y.imageSmoothingQuality = 'high';
  if (K.pic) y.filter = K.pic;
  y.drawImage(img, pad, pad, W, H);
  y.filter = 'none';
  if (K.duo) duoInk(y, b, K.duo.pic);
  if (K.dots) inkDots(y, b.width, b.height, Math.max(5, H / 95));
  for (let i = 0; i < 28; i++) {
    const r = rim * (0.75 + 0.4 * rnd(Math.floor(i / 3) + s)),
      v = (i / 28) * Math.PI * 2;
    z.drawImage(b, Math.cos(v) * r, Math.sin(v) * r);
  }
  z.globalCompositeOperation = 'source-in';
  z.fillStyle = K.rim;
  z.fillRect(0, 0, d.width, d.height);
  x.shadowColor = 'rgba(24,14,10,.5)';
  x.shadowBlur = H * 0.022;
  x.shadowOffsetX = H * 0.01;
  x.shadowOffsetY = H * 0.016;
  x.drawImage(d, 0, 0);
  x.shadowColor = 'transparent';
  x.drawImage(b, 0, 0);
  return { c: a, w: W, h: H, pad, k: 1 };
}
/* 宽高比：没载入时也要知道，才能先把字摆好 */
function aspectOf(p) {
  if (hasCut(p.id)) {
    const q = CUTOUTS[p.id][p.n % CUTOUTS[p.id].length];
    return q[0] / q[1];
  }
  const m = MEDIA[p.id];
  return m ? m.w / m.h : 1;
}
/* 照片下边是不是被切断的（只拍到半身），是的话要贴着画面或纸的边放 */
const poseOf = p => (hasCut(p.id) && CUTOUTS[p.id][p.n % CUTOUTS[p.id].length][2]) || 0,
  flatCut = p => poseOf(p) === 1;
/* 贴上去：图的中心在 (0, y)，flip 左右翻过来 */
function stick(k, y, s = 1, flip = false) {
  if (s <= 0) return;
  g.save();
  g.translate(0, y);
  s *= k.k;
  g.scale(flip ? -s : s, s);
  g.drawImage(k.c, -k.c.width / 2, -k.c.height / 2);
  g.restore();
}
