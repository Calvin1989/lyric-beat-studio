/* 从歌词里看出该配什么小图案、哪个字该怎么动。这里只有词表和找词，不画东西。
   中文按整个词找：先找长的，“火车”不会当成“火”；只有一个字的词，要它自己单独成词才算 */
/* 图案：[哪个图案, 怎么出现, 英文, 中文]。怎么出现的名字在 motifs.js 的 PUTS 和 weather.js 的 SKIES 里，写了几个就轮着用，空着用 PUT_AUTO。
   同一个图案可以写几行，词不同，出现的方式也不同。排在前面的优先 */
const PUT_AUTO = 'pop sides hop pop row peek';
const WORDS = [
  ['crack', 'pop sides', /^(heartbreak\w*|heartbroken)$/, '心碎 伤心 破碎的心 碎了心 分手 失恋'],
  [
    'drop',
    'rain',
    /^(rain\w*|storm\w*)$/,
    '雨 下雨 下雨天 大雨 细雨 雨天 雨夜 雨水 雨滴 雨季 暴雨 春雨 秋雨 淋雨 雨声 雨中 烟雨 风雨 梅雨 骤雨 雷雨 雨点 雨后'
  ],
  [
    'flake',
    'snow',
    /^(snow\w*|winter|december|frozen|freez\w*|christmas)$/,
    '雪 下雪 大雪 雪花 初雪 飘雪 白雪 冬天 冬季 寒冬 冬夜 雪地 雪夜 冰雪 风雪 圣诞 圣诞节 落雪 积雪'
  ],
  ['flower', 'petals', /^petals?$/, '花瓣 落花 樱花 花落 飞花 桃花 花雨 落樱 花谢 梨花 杏花 漫天花'],
  [
    'leaf',
    'leaves',
    /^(autumn|leaf|leaves|september|october|november)$/,
    '落叶 枫叶 秋天 秋风 秋 树叶 深秋 秋叶 黄叶 叶子 秋日 秋色 晚秋 叶落'
  ],
  ['meteor', 'stars', /^(starlight|stardust)$/, '流星 流星雨 星空 繁星 星河 银河 满天星 星光 星海 漫天星光 星辰 群星 星夜'],
  ['star', 'burst sides hop', /^(stars?|shine|shining|sparkl\w*|glitter\w*|shimmer\w*)$/, '星星 星 星座 闪耀 闪烁 恒星 北极星 启明星'],
  ['swan', 'cross', /^swans?$/, '天鹅'],
  ['butterfly', 'cross', /^butterfl(y|ies)$/, '蝴蝶 化蝶 蝶'],
  ['bee', 'cross', /^bees?$/, '蜜蜂'],
  ['cat', 'peek pop', /^(cats?|kitt(y|en)\w*)$/, '猫 猫咪 小猫 黑猫 白猫 流浪猫 野猫'],
  ['dog', 'peek pop', /^(dogs?|pupp(y|ies))$/, '狗 小狗 狗狗 流浪狗 忠犬'],
  ['rabbit', 'peek pop', /^(rabbits?|bunny)$/, '兔子 小白兔 玉兔'],
  ['bear', 'peek pop', /^(bears?|teddy)$/, '小熊 熊 布偶 娃娃 玩偶'],
  ['fish', 'cross', /^fish(es)?$/, '鱼 小鱼 金鱼 鱼儿 游鱼'],
  ['whale', 'cross', /^(whales?|dolphins?)$/, '鲸鱼 鲸 海豚 蓝鲸'],
  ['wolf', 'peek pop', /^(wolf|wolves|fox\w*)$/, '狼 野狼 狼群 狐狸'],
  ['lion', 'peek pop', /^(lions?|tigers?)$/, '狮子 老虎 猛兽'],
  [
    'heart',
    'rise burst hop',
    /^(love[sdr]?|loving|lovers?|hearts?|darling|sweethearts?|valentine|adore)$/,
    '爱 爱你 我爱你 爱情 爱人 相爱 恋爱 爱恋 心跳 心动 心脏 真爱 深爱 爱过 最爱 热恋 恋人 情人 爱意 心上人 爱上 爱着 告白 表白'
  ],
  ['lips', 'pop burst', /^(kiss\w*|lips?)$/, '吻 亲吻 嘴唇 初吻 拥吻 热吻 唇 吻别 吻我 吻你'],
  ['hug', 'pop', /^(hug\w*|embrac\w*|arms)$/, '拥抱 抱紧 怀抱 怀里 抱着 抱住 相拥 紧抱 抱抱 依偎'],
  [
    'cry',
    'pop peek',
    /^(cry|cries|cried|crying|tears?|weep\w*|sobb?\w*)$/,
    '哭 哭泣 眼泪 泪水 流泪 泪 泪流 泪光 泪痕 痛哭 哭了 落泪 含泪 哭着 哽咽 热泪'
  ],
  ['umbrella', '', /^umbrellas?$/, '伞 雨伞 撑伞 打伞 油纸伞 伞下'],
  ['rose', '', /^roses?$/, '玫瑰 玫瑰花 红玫瑰 白玫瑰'],
  ['sunflower', '', /^sunflowers?$/, '向日葵'],
  ['bouquet', '', /^bouquets?$/, '花束 捧花 捧着花'],
  ['clover', '', /^clovers?$/, '四叶草 幸运草 好运 幸运'],
  ['sprout', '', /^(seeds?|sprouts?)$/, '发芽 嫩芽 种子 小草 新芽 萌芽 青草 草地 生根'],
  ['cactus', '', /^(cactus|desert)$/, '仙人掌 沙漠 荒漠'],
  [
    'flower',
    '',
    /^(flowers?|bloom\w*|daisy|daisies|lil(y|ies)|spring|garden\w*|lavender)$/,
    '花 花儿 花朵 鲜花 花开 春天 花园 花香 开花 野花 百花 春日 繁花 茉莉 栀子花 蔷薇 春风 花海 花季 油菜花 花田 春暖花开'
  ],
  ['tree', 'pop peek', /^(trees?|forests?|woods|branches)$/, '树 大树 森林 树林 树下 树荫 梧桐 树梢 榕树 树影 枝头'],
  ['mountain', 'back pop', /^(mountains?|hills?|peaks?)$/, '山 高山 山川 山顶 群山 山峰 雪山 山谷 青山 远山 山河 山岗 翻山 山丘 山脚'],
  ['island', 'back pop', /^(islands?)$/, '小岛 岛屿 孤岛 海岛'],
  ['rainbow', 'back pop', /^rainbows?$/, '彩虹'],
  ['sunset', 'back pop', /^(sunsets?|dusk|twilight)$/, '夕阳 黄昏 日落 晚霞 落日 斜阳 余晖 残阳 傍晚'],
  ['moon', 'back pop peek', /^(moon\w*|midnight)$/, '月亮 月光 明月 弯月 月色 圆月 月牙 新月 残月 月下 满月 月圆 明月光'],
  [
    'sun',
    'back pop peek',
    /^(sun\w*|summer\w*|daylight|dawn|august|july|june)$/,
    '太阳 阳光 夏天 清晨 黎明 日出 朝阳 晨光 盛夏 夏日 烈日 晴天 夏夜 早晨 晴朗 曙光 骄阳 破晓'
  ],
  ['cloud', 'cross', /^(clouds?|sky|skies|heaven\w*)$/, '云 白云 云朵 乌云 云端 天空 蓝天 云海 云彩 浮云 天边 云层 云雾'],
  ['wind', 'peek', /^(wind\w*|breeze)$/, '吹风 大风 狂风 风吹 晚风 微风 海风 起风 风中 清风 吹过 迎风 风起 凉风'],
  ['bolt', '', /^(lightning|thunder|electric|shock\w*)$/, '闪电 雷声 打雷 雷电 触电'],
  ['firework', 'burst pop', /^fireworks?$/, '烟火 烟花 花火'],
  [
    'fire',
    '',
    /^(fires?|burn\w*|flames?|matches|ashes|blaz\w*)$/,
    '火 火焰 燃烧 烈火 火光 火花 火苗 点燃 篝火 烧 焚烧 炽热 滚烫 火热 灰烬'
  ],
  ['candle', '', /^candles?$/, '蜡烛 烛光 烛火'],
  ['lantern', '', /^lanterns?$/, '灯笼 花灯 天灯 孔明灯'],
  ['bulb', '', /^(lamp|lights?|glow\w*|idea)$/, '灯 灯光 灯火 路灯 霓虹 开灯 关灯 台灯 一盏灯 街灯 灯塔 点亮'],
  [
    'bird',
    'cross',
    /^(birds?|wings?|freedom|ravens?|doves?)$/,
    '鸟 小鸟 飞鸟 鸽子 翅膀 燕子 候鸟 海鸥 大雁 雁 麻雀 飞翔 高飞 羽翼 白鸽 乌鸦 雄鹰'
  ],
  ['turtle', 'cross', /^(turtles?|tortoise)$/, '乌龟 海龟 蜗牛'],
  ['horse', 'cross', /^horses?$/, '马 骏马 骑马 白马 野马 战马 策马'],
  ['metro', 'cross', /^(subways?|metro)$/, '地铁 地铁站 末班地铁'],
  ['bus', 'cross', /^bus(es)?$/, '公交车 公交 末班车 巴士 班车 校车'],
  ['bike', 'cross', /^(bikes?|bicycles?)$/, '自行车 单车 脚踏车 骑车'],
  ['train', 'cross', /^(trains?|railroad|station)$/, '火车 列车 火车站 站台 月台 车站 铁轨 铁路 高铁 绿皮火车'],
  ['plane', 'cross', /^(planes?|airplanes?|airport|flights?|jet)$/, '飞机 机场 航班 机票 登机 起飞 降落'],
  ['boat', 'cross', /^(boats?|ships?|sail\w*)$/, '船 小船 帆船 航行 轮船 远航 帆 孤舟 小舟 扁舟 渡船 摆渡 船只 起航 扬帆'],
  ['rocket', 'pop rise', /^(rockets?|astronaut)$/, '火箭 宇航员 太空'],
  ['road', '', /^(roads?|highway|freeway|streets?)$/, '公路 马路 高速 十字路口 路口 岔路'],
  [
    'car',
    'cross',
    /^(cars?|driv\w*|drove|truck|headlights?|wheel|ride|riding|backseat|passenger)$/,
    '车 开车 汽车 兜风 车窗 车流 出租车 跑车 后座 副驾驶 车里 赛车 车轮 车灯 坐车 上车 下车'
  ],
  ['bag', '', /^(suitcase|luggage|pack\w*)$/, '行李 行李箱 行囊 流浪 旅行 旅途 远行 背包 旅人'],
  ['map', '', /^maps?$/, '地图'],
  ['compass', '', /^compass$/, '指南针 方向 迷路 罗盘'],
  ['anchor', '', /^(anchor|harbou?r)$/, '港湾 靠岸 码头 海港 停泊 抛锚'],
  ['bridge', 'back pop', /^bridges?$/, '桥 桥上 断桥 石桥 天桥 大桥'],
  ['city', 'back pop', /^(city|cities|downtown|building\w*)$/, '城市 高楼 大厦 都市 楼顶 天台 大楼 座城'],
  ['tent', '', /^(tents?|camping)$/, '帐篷 露营'],
  ['wheel', 'back pop', /^(carnival|carousel|ferris)$/, '摩天轮 游乐园 旋转木马 游乐场'],
  [
    'wave',
    'pop peek',
    /^(oceans?|seas?|waves?|beach\w*|shore|tide|swim\w*|rivers?|drown\w*)$/,
    '海 大海 海浪 沙滩 海边 海洋 海水 浪 浪花 河 江 潮水 浪潮 深海 海岸 河流 海底 海滩 潮汐 海上 江水 湖 湖水'
  ],
  ['message', '', /^(text|texts|texted|messages?|voicemail)$/, '微信 短信 消息 信息 聊天 已读 未读 对话框 对话 语音 留言'],
  ['phone', '', /^(phones?|call|calls|called|calling|dial\w*|telephone)$/, '电话 手机 来电 号码 通话 屏幕 拨打 拨通'],
  ['signal', '', /^(signals?)$/, '信号 网络'],
  ['battery', '', /^(battery|exhausted|tired)$/, '疲惫 耗尽 电量 累了 好累 很累 没电'],
  [
    'letter',
    '',
    /^(letters?|mail|envelope|wrote|writing|written|postcards?)$/,
    '信 写信 信纸 情书 信封 书信 来信 寄信 明信片 信笺 寄出 邮筒 邮票 一封信'
  ],
  ['pencil', '', /^(pen|pencils?|draw\w*|write)$/, '铅笔 笔 写下 笔尖 涂鸦 钢笔 橡皮'],
  ['paint', '', /^(paint\w*|colou?rs?|canvas)$/, '画 画笔 颜色 色彩 油画 水彩 画面 描绘 五颜六色 调色盘 画布'],
  ['hourglass', '', /^(hourglass|moments?)$/, '沙漏 时光 流逝 岁月 光阴 年华 流年 倒计时 似水年华'],
  [
    'clock',
    '',
    /^(time|times|clocks?|hours?|minutes?|late|yesterday|tomorrow|wait\w*|seconds?|o'clock)$/,
    '时间 时钟 闹钟 钟表 小时 分钟 等待 时针 秒针 分针 秒钟 准时 等候 迟到 时刻'
  ],
  ['calendar', '', /^(calendar|days?|month|anniversary)$/, '日历 纪念日 日期 星期天 星期 周末 每一天 日子'],
  ['door', '', /^(doors?|knock\w*|doorway|porch|hallway)$/, '门 敲门 门口 开门 房门 关门 家门 大门 门外 推开门'],
  ['window', '', /^windows?$/, '窗 窗户 窗外 窗边 窗前 窗台 窗口 玻璃窗'],
  ['mirror', '', /^(mirrors?|reflection)$/, '镜子 镜中 倒影 镜前'],
  ['key', '', /^(keys?|unlock\w*)$/, '钥匙 密码 解开 答案'],
  ['lock', '', /^(locks?|locked|secrets?|cage\w*|prison)$/, '锁 秘密 上锁 牢笼 封锁 锁住 囚禁'],
  ['chain', '', /^(chains?|tied)$/, '枷锁 束缚 锁链 牵绊 羁绊 捆绑'],
  [
    'house',
    '',
    /^(homes?|house\w*|neighborhood|town|hometown|bedroom)$/,
    '家乡 回家 房子 小镇 家 故乡 老家 屋檐 屋顶 小屋 想家 老房子 房间'
  ],
  ['bed', '', /^(bed|pillow|awake|wake)$/, '床 枕头 被窝 失眠 醒来 枕边 床边 被子 起床'],
  ['sleep', '', /^(sleep\w*|asleep|tired)$/, '睡 睡着 入睡 沉睡 睡觉 熟睡 晚安 睡吧 睡去'],
  ['dream', '', /^dream\w*$/, '梦 梦想 做梦 梦里 梦境 美梦 梦见 入梦 梦中 噩梦 追梦 白日梦 梦醒'],
  ['sofa', '', /^(sofa|couch)$/, '沙发'],
  ['chair', '', /^(chairs?|bench|seat)$/, '长椅 椅子 座位 板凳 长凳 座椅'],
  ['backpack', '', /^(school|backpack|classroom)$/, '书包 学校 上学 放学 校园 同学 教室 课桌 操场 校服 课堂'],
  [
    'book',
    '',
    /^(books?|stor(y|ies)|pages?|chapter|read|reading|library|teacher)$/,
    '书 故事 书本 小说 日记 诗 诗歌 诗句 童话 篇章 日记本 诗集 剧本 书页 一页 翻开'
  ],
  ['cap', '', /^(graduat\w*|college|diploma|senior|freshman)$/, '毕业 大学 毕业照 毕业季'],
  ['film', '', /^(film|movies?|scenes?)$/, '电影 电影院 剧情 导演 镜头 主角 散场 落幕 片尾'],
  ['tv', '', /^(tv|television)$/, '电视 电视机 动画片'],
  [
    'camera',
    '',
    /^(pictures?|photos?|photographs?|camera|polaroids?|memor(y|ies)|remember\w*)$/,
    '照片 相机 回忆 拍照 合照 相片 相册 记忆 合影 快门 底片 定格'
  ],
  ['ticket', '', /^tickets?$/, '票 车票 门票 票根 船票 票据 电影票'],
  ['beer', '', /^beers?$/, '啤酒'],
  [
    'glass',
    '',
    /^(wine|champagne|drink\w*|drunk|bar|toast|whiskey|bottles?|cheers)$/,
    '酒 干杯 喝酒 红酒 酒杯 美酒 烈酒 酒吧 喝醉 醉 举杯 酒精 一杯酒 微醺 宿醉 醉了 酒馆'
  ],
  ['tea', '', /^(boba|bubble)$/, '奶茶 珍珠奶茶 汽水 可乐 果汁 吸管 冰块'],
  ['cup', '', /^(coffee|tea|cafe)$/, '咖啡 茶 咖啡店 热茶 咖啡馆 拿铁 一杯茶 清茶 茶水 热咖啡'],
  ['bowl', '', /^(noodles?|soup|dinner|rice)$/, '面条 泡面 火锅 热汤 晚餐 吃饭 早餐 碗 饭 米饭 夜宵 拉面 一碗'],
  ['icecream', '', /^(ice-?cream|popsicle)$/, '冰淇淋 雪糕 冰棍 甜筒 冰激凌'],
  ['lollipop', '', /^(lollipops?|cand(y|ies))$/, '棒棒糖 糖果 糖 甜蜜 糖衣'],
  ['candy', '', /^(sugar|sweets?|honey)$/, '甜 很甜 蜂蜜 甜甜 甜甜的 香甜 蜜糖'],
  ['cake', '', /^(birthdays?|cake)$/, '生日 蛋糕 生日快乐'],
  ['apple', '', /^apples?$/, '苹果'],
  ['cherry', '', /^cherr(y|ies)$/, '樱桃'],
  ['lemon', '', /^lemons?$/, '柠檬 酸涩 柠檬树'],
  ['berry', '', /^(strawberr(y|ies)|berries)$/, '草莓'],
  ['melon', '', /^(watermelons?)$/, '西瓜'],
  [
    'note',
    'rise hop burst',
    /^(songs?|sing\w*|sang|music|melod(y|ies)|tune)$/,
    '歌 唱歌 音乐 旋律 歌声 歌谣 情歌 唱 歌曲 哼唱 乐章 老歌 哼着歌 高歌 音符 首歌'
  ],
  ['guitar', '', /^(guitars?|strings)$/, '吉他 琴弦 弹琴 弹吉他'],
  ['piano', '', /^pianos?$/, '钢琴 琴键 琴声 黑白键'],
  ['drum', '', /^drums?$/, '鼓 鼓点 鼓声 打鼓 敲锣'],
  ['mic', '', /^(microphone|mic|scream\w*|shout\w*|stage|crowd)$/, '话筒 尖叫 舞台 麦克风 呐喊 演唱会 大声唱'],
  ['headphone', '', /^(headphones?|listen\w*)$/, '耳机 单曲循环'],
  ['radio', '', /^radio$/, '收音机 电台 广播'],
  ['disc', '', /^(records?|vinyl|cd)$/, '唱片 磁带 黑胶 随身听'],
  ['bell', '', /^bells?$/, '铃声 铃铛 风铃 钟声 铃'],
  ['shoe', '', /^(shoes?|sneakers?|heels|run|running|ran)$/, '鞋 球鞋 跑 奔跑 跑步 高跟鞋 鞋子 帆布鞋 狂奔 飞奔'],
  ['foot', '', /^(walk\w*|steps?|feet|footsteps?|footprints?)$/, '脚印 脚步 足迹 走路 步伐 散步 漫步 脚步声'],
  ['dress', '', /^(dress\w*|gown|danc\w*)$/, '裙子 裙 跳舞 舞步 连衣裙 裙摆 起舞 舞蹈 长裙 舞池 翩翩起舞'],
  ['shirt', '', /^(shirts?|jeans)$/, '衬衫 衬衣 白衬衫 外套 衣服 衣角 牛仔裤 毛衣 衣衫'],
  ['scarf', '', /^scar(f|ves)$/, '围巾'],
  ['hat', '', /^hats?$/, '帽子'],
  ['glasses', '', /^(glasses|sunglasses)$/, '眼镜 墨镜'],
  ['lipstick', '', /^(lipstick|makeup)$/, '口红 化妆 红唇 妆'],
  [
    'ring',
    '',
    /^(rings?|marr(y|ied|iage)|wife|husband|wedding|bride)$/,
    '戒指 结婚 嫁 婚礼 新娘 求婚 嫁给我 娶 新郎 婚纱 誓言 嫁衣 白头偕老'
  ],
  ['gem', '', /^(diamonds?|jewel\w*|treasure)$/, '钻石 宝石 珍宝 宝藏 水晶'],
  [
    'crown',
    '',
    /^(crowns?|king|kings|queens?|princess|prince|castle|kingdom|throne)$/,
    '王冠 国王 女王 公主 王子 城堡 王国 皇冠 称王 王者'
  ],
  ['money', '', /^(money|cash|rich|dollars?|million\w*)$/, '钱 金钱 富有 赚钱 财富 有钱 花钱 工资 百万'],
  ['coin', 'burst pop', /^(coins?|gold|golden)$/, '硬币 金币 黄金'],
  ['gift', '', /^(gifts?|presents?|surprise\w*)$/, '礼物 惊喜 圣诞礼物'],
  ['balloon', 'rise', /^balloons?$/, '气球 告白气球'],
  ['party', 'burst', /^(party|parties|celebrat\w*)$/, '派对 庆祝 狂欢 聚会 庆典 欢呼 节日'],
  ['trophy', '', /^(win|winner|champion\w*|victory|trophy)$/, '冠军 胜利 赢 奖杯 赢了 荣耀 凯旋 夺冠 赢家'],
  ['flag', '', /^flags?$/, '旗帜 旗 红旗 国旗'],
  ['target', '', /^(goals?|target)$/, '目标 靶心 终点'],
  ['ball', 'hop pop', /^(basketball|ball)$/, '篮球 打球 投篮 足球 皮球'],
  ['kite', 'cross rise', /^kites?$/, '风筝 纸飞机 纸鸢'],
  ['game', '', /^(games?|play\w*)$/, '游戏 通关 玩家 玩游戏 存档'],
  ['dice', '', /^(dice|gambl\w*|luck\w*|bet)$/, '骰子 赌注 赌 赌局 筹码'],
  ['chess', '', /^chess$/, '棋子 棋局 下棋 棋盘'],
  ['puzzle', '', /^(puzzles?|pieces?)$/, '拼图 碎片 拼凑'],
  ['magnet', '', /^magnets?$/, '磁铁 吸引 引力'],
  ['scissors', '', /^(scissors|cut)$/, '剪刀 剪断 剪掉'],
  ['bandage', '', /^(heal\w*|scars?|wounds?|hurt\w*)$/, '伤口 伤疤 受伤 治愈 愈合 疗伤 伤痕 痊愈 伤害 疤痕'],
  ['medicine', '', /^(pills?|medicine|cure)$/, '药 解药 毒药 良药 止痛药 药片'],
  ['bomb', '', /^(bombs?|explo\w*)$/, '炸弹 爆炸 引爆 倒数'],
  ['sword', '', /^(swords?|fight\w*|battle\w*)$/, '剑 刀剑 战斗 江湖 长剑 利剑 拔剑 刀光剑影 对决 仗剑'],
  ['shield', '', /^(shield|protect\w*|armou?r)$/, '守护 保护 盾牌 铠甲 盔甲 盾'],
  ['strong', '', /^(strong\w*|power\w*)$/, '加油 力量 坚强 勇敢 无敌 倔强 逞强'],
  ['boxing', '', /^(punch\w*|fists?)$/, '拳头 出拳 反击'],
  ['robot', '', /^robots?$/, '机器人 机器'],
  ['ghost', '', /^(ghosts?|haunt\w*)$/, '幽灵 鬼魂 灵魂 鬼'],
  ['mask', '', /^(masks?|pretend\w*|fake)$/, '面具 伪装 假装 戴上面具 演戏 小丑'],
  ['pray', '', /^(pray\w*|wish\w*|hope\w*)$/, '许愿 祈祷 愿望 心愿 祈求 许个愿 许下'],
  ['hold', '', /^(promise\w*|together|hold|holding|held)$/, '牵手 约定 承诺 牵着 十指紧扣 拉钩 握手 牵着手 握紧 手牵手 携手 牵起'],
  ['hand', '', /^(hello|goodbye|bye|waved|waving)$/, '挥手 再见 你好 招手 拜拜 告别 道别 说再见'],
  ['baby', '', /^(child\w*|kids?)$/, '孩子 小孩 童年 小时候 儿时 孩童 小朋友'],
  ['eye', '', /^(eyes?|stare\w*|watch\w*|blind)$/, '眼睛 双眼 目光 眼神 凝视 眼里 眼眸 对视 眼中 看见 双眸 瞳孔'],
  ['laugh', '', /^(laugh\w*|funny?|jokes?)$/, '大笑 笑话 笑声 哈哈 哈哈哈 傻笑 嘲笑'],
  ['smile', '', /^(smil\w*|happy|happiness)$/, '笑 微笑 笑容 快乐 幸福 开心 笑脸 笑着 欢笑 高兴 笑颜 笑靥'],
  ['shy', '', /^(crush|blush\w*)$/, '喜欢 喜欢你 暗恋 害羞 脸红 迷恋 我喜欢你 喜欢上 羞涩'],
  ['angry', '', /^(angry|mad|hate\w*|rage)$/, '生气 愤怒 吵架 讨厌 争吵 怒火 恨'],
  ['spark', 'burst sides', /^(magic\w*|miracle\w*|bright|sparks?)$/, '魔法 奇迹 光芒 发光 闪光 耀眼 灿烂 璀璨 光辉 绚烂 闪亮'],
  ['planet', 'back pop', /^(universe|planets?|galaxy|space)$/, '宇宙 星球 行星'],
  ['globe', 'back pop', /^(world|earth)$/, '世界 地球 全世界 环游世界'],
  ['feather', 'rise pop', /^feathers?$/, '羽毛']
];
/* 里面有上面的字，但说的不是那个意思。找到就跳过去，不配图案也不动 */
const NOT_THAT =
  '花光 花掉 花费 花样 花心 眼花 雪白 心里 开门见山 相信 信任 自信 信仰 信念 坚信 确信 可信 迷信 失信 守信 书写 画地为牢 马上 立马 罗马 门槛 部门 热门 专门 江南 海量 上海 海报 人海 脑海 茶几 山寨 灯红酒绿 大家 人家 国家 回头 笑里藏刀 可笑 飞快 飞速 是非 转眼 好转 转角 辗转 起点 沉重 沉稳 角落 村落 部落 下落 落后 落款 段落 醉心 深沉 落寞 失落 冷落 升级 雨露均沾 火速 飞蛾 抖音 梦幻';
/* 太常见的词，只有在一句里没有更具体的词、上一句也没有图案时才用 */
const WEAK = new Set(
  (
    'time times see saw look looks looked looking wait waiting call called hold holding run read late day days power wake world light lights night play fun cut drink ' +
    '爱 爱你 时间 世界 全世界 回忆 眼睛 眼里 看见 天空 快乐 幸福 喜欢 喜欢你 笑 家 唱 歌 书 画 门 方向 日子 每一天 记忆 故事 梦 光芒 等待 房间 车 酒 答案 城市 流浪 岁月 时光'
  ).split(' ')
);
/* 字的动作：意思是“坠落”的就掉下来，“旋转”的就转一圈。画法在 word.js 的 senseMove */
const MOVES = [
  [
    'split',
    /^(broke|broken|break\w*|ruin\w*|tear|torn|crash\w*|shatter\w*|apart|split|crack\w*)$/,
    '碎 破碎 心碎 撕裂 撕碎 崩溃 崩塌 裂开 粉碎 打破 决裂 破裂 打碎 碎裂 瓦解 支离破碎 划破 割裂'
  ],
  [
    'drop',
    /^(fall|falls|falling|fell|down|drop\w*|sink\w*|low|under|rain\w*)$/,
    '落 掉 坠 沉 坠落 掉下 掉下来 落下 跌落 下坠 沉没 沉入 沉沦 坠入 跌倒 掉落 降落 倒下 滑落 跌进 陷落 沉下 滴落 垂下 掉进'
  ],
  [
    'rise',
    /^(up|rise|rising|rose|fly|flying|high|higher|above|climb\w*|lift\w*|over)$/,
    '飞 升 飞翔 飞向 飞过 起飞 升起 上升 飘起 高飞 腾空 攀登 飞上 飞去 飞越 扬起 浮起 展翅 高空 爬上'
  ],
  [
    'shake',
    /^(shak\w*|trembl\w*|scared|afraid|fear|nervous|crazy|mad|cold|earthquake|scream\w*|loud)$/,
    '抖 颤抖 发抖 害怕 疯狂 恐惧 震动 呐喊 尖叫 战栗 颤动 心跳 震撼 咆哮 嘶吼 慌张 惊慌 发疯 颤栗 紧张 寒冷 冰冷'
  ],
  [
    'dash',
    /^(run|running|ran|fast|faster|rush\w*|go|going|chas\w*|drive|driving|speed\w*|race\w*)$/,
    '跑 冲 闯 追 奔跑 飞奔 狂奔 追逐 追赶 奔向 逃跑 冲破 疾驰 冲向 赶路 奔赴 冲刺 飞驰 穿越 逃离 追寻 奔波'
  ],
  [
    'spin',
    /^(turn|turns|turned|turning|spin\w*|around|round|dance|dancing|danced|twist\w*|dizzy)$/,
    '转 旋转 转身 转圈 跳舞 打转 回头 翻转 颠倒 起舞 转动 眩晕 天旋地转 辗转反侧 回旋 舞动 轮回 兜圈'
  ],
  [
    'grow',
    /^(big|bigger|never|always|forever|all|every|everything|huge|now|love)$/,
    '永远 巨大 放大 长大 盛开 绽放 爆发 永恒 怒放 全世界 辽阔 澎湃 沸腾 膨胀 盛大 浩瀚 最后一次 热爱'
  ],
  [
    'shrink',
    /^(small|little|tiny|quiet\w*|whisper\w*|alone|lonely|nothing)$/,
    '渺小 微小 缩小 悄悄 沉默 寂静 孤单 孤独 安静 卑微 轻声 寂寞 一个人 悄然 静静 低语 小小 轻轻 微弱'
  ],
  [
    'fade',
    /^(gone|fade\w*|ghost\w*|leave|leaving|left|lost|lose|goodbye|disappear\w*|forget\w*|forgot\w*|vanish\w*|away)$/,
    '消失 离开 忘记 遗忘 模糊 远去 褪色 消散 散去 告别 再见 淡去 失去 离去 熄灭 忘了 忘掉 凋零 凋谢 淡忘 走远 失散 散落 远走 不见 黯淡 逝去 冷却'
  ],
  [
    'sway',
    /^(sway\w*|slow|slowly|drift\w*|float\w*|breeze|wind|swing\w*|drunk|dream\w*)$/,
    '飘 摇 醉 摇摆 摇曳 飘荡 漂泊 荡漾 微风 晃动 漂浮 流浪 飘摇 浮沉 飘散 摇晃 摇摇欲坠 徘徊 漂流 晚风 飘零 飘扬 飘落'
  ]
];
/* 沉重的内容不放可爱的小图案，画面也选安静的 */
const SOLEMN = /\b(die[sd]?|dead|death|dying|funeral|graves?|coffin|buried|suicide|kill\w*|cemetery|casket|passed away)\b/i,
  SOLEMN_ZH = /死|葬|墓|自杀|去世|离世|逝去/;

/* 英文词去掉大小写、标点和词尾，和词表对得上 */
const bare = w =>
  w
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^a-z]+|[^a-z]+$/g, '')
    .replace(/in'$/, 'ing')
    .replace(/'(s|ll|d|re|ve|m)$/, '');
/* 把词表翻成“词 → 第几行”，查起来快。Z 是中文写在一行的第几格 */
function bookOf(list, z) {
  const B = new Map(NOT_THAT.split(' ').map(w => [w, -1]));
  list.forEach((r, k) => {
    for (const w of r[z].split(' ')) if (!B.has(w)) B.set(w, k);
  });
  return { B, most: Math.max(...[...B.keys()].map(w => w.length)), memo: new Map() };
}
const PIC_BOOK = bookOf(WORDS, 3),
  MOVE_BOOK = bookOf(MOVES, 2);
/* 在一句中文里找词，返回 [{ w 哪个词, at 第几个字开始, k 词表第几行 }]。
   词的开头或结尾要正好落在分词的地方，“开心花怒放”里就不会找出“心花” */
function zhFind(s, book) {
  let R = book.memo.get(s);
  if (R) return R;
  R = [];
  const C = cutsOf(s),
    cut = i => i === s.length || C.has(i);
  for (let i = 0; i < s.length; i++)
    for (let n = Math.min(book.most, s.length - i); n; n--) {
      const w = s.slice(i, i + n),
        k = book.B.get(w);
      if (k == null || !(n > 1 ? !SEG || cut(i) || cut(i + n) : cut(i) && (cut(i + 1) || !isC(s[i + 1])))) continue;
      if (k >= 0) R.push({ w, at: i, k });
      i += n - 1;
      break;
    }
  if (book.memo.size > 900) book.memo.clear();
  book.memo.set(s, R);
  return R;
}
/* 第 at 个字在第几个词里。W 是 toks 拆出来的 */
const wordAt = (W, at) =>
  Math.max(
    0,
    W.findLastIndex(w => w.at <= at)
  );
/* 这一句能配的图案，合适的排前面：[{ k 词表第几行, wi 对着第几个词, v 多合适 }]。
   英文歌没有合适的，就看译文，位置按比例估 */
function picsIn(text, tr, W) {
  const R = [],
    add = (k, wi, w) => R.push({ k, wi, v: (WEAK.has(w) ? 1 : 3) - k * 0.001 });
  W.forEach((w, wi) => {
    const b = bare(w.w);
    if (b) WORDS.forEach((r, k) => r[2].test(b) && add(k, wi, b));
  });
  for (const h of zhFind(text, PIC_BOOK)) add(h.k, wordAt(W, h.at), h.w);
  if (tr && !R.some(q => q.v > 2))
    for (const h of zhFind(tr, PIC_BOOK)) R.push({ k: h.k, wi: Math.floor((h.at / tr.length) * W.length), v: 1.6 - h.k * 0.001 });
  return R.sort((a, b) => b.v - a.v);
}
/* 每个词该怎么动，没有的是空 */
function movesIn(text, W) {
  const R = W.map(w => MOVES.find(m => m[1].test(bare(w.w)))?.[0]);
  for (const h of zhFind(text, MOVE_BOOK))
    for (let i = wordAt(W, h.at); i < W.length && W[i].at < h.at + h.w.length; i++) R[i] = MOVES[h.k][0];
  return R;
}
