/* 小动画图库：全部是原创的简单图形。每个图标画在 -100..100 的方框里。
   颜色 a 是主色、b 是点缀、c 是深色；想加新图标，在 ICON 里加一行，再到 WORDS 里写上触发它的词 */
const ICON = {
  heart: [
    ['a', 'M0 78C-96 12-84-66-38-66C-14-66 0-48 0-34C0-48 14-66 38-66C84-66 96 12 0 78Z'],
    ['b', 'M-46-44C-62-38-64-18-56-4C-50-18-46-30-34-38Z']
  ],
  crack: [
    ['a', 'M-6 74C-96 12-84-66-38-66C-20-66-8-56-4-44L-22-18L4 6L-14 34Z'],
    ['b', 'M10 76C98 12 84-66 40-66C24-66 14-60 8-48L-6-20L22 4L4 34Z']
  ],
  star: [['a', 'M0-86L24-30L84-26L38 14L52 74L0 42L-52 74L-38 14L-84-26L-24-30Z']],
  moon: [
    ['a', 'M24-84A86 86 0 1 0 76 44A70 70 0 0 1 24-84Z'],
    ['b', 'M58-58L64-42L80-38L64-32L58-16L52-32L36-38L52-42Z']
  ],
  sun: [
    [
      'b',
      'M0-96L16-62L52-80L50-42L88-34L64-2L92 28L54 38L56 78L20 62L0 96L-20 62L-56 78L-54 38L-92 28L-64-2L-88-34L-50-42L-52-80L-16-62Z'
    ],
    ['a', 'M0-48A48 48 0 1 0 1-48Z']
  ],
  cloud: [['a', 'M-60 42A36 36 0 0 1-58-28A46 46 0 0 1 28-42A34 34 0 0 1 62 42Z']],
  bolt: [['a', 'M18-92L-52 12L-8 12L-22 92L56-22L10-22Z']],
  drop: [
    ['a', 'M0-84C36-30 54-4 54 28A54 54 0 0 1-54 28C-54-4-36-30 0-84Z'],
    ['b', 'M-32 24A34 34 0 0 0-4 60L-6 46A24 24 0 0 1-20 22Z']
  ],
  flake: [
    ['a', 'M-6-90H6V-10L74-50L80-40L12 0L80 40L74 50L6 10V90H-6V10L-74 50L-80 40L-12 0L-80-40L-74-50L-6-10Z'],
    ['b', 'M-26-78L0-52L26-78L26-64L0-38L-26-64ZM-26 78L0 52L26 78L26 64L0 38L-26 64Z']
  ],
  leaf: [
    ['a', 'M-70 66C-84-30-10-84 78-78C84 10 30 82-54 58Z'],
    ['c', 'M-84 84L40-44L44-38L-76 90Z']
  ],
  flower: [
    ['a', 'M0 -86A36 36 0 1 0 1 -86Z'],
    ['a', 'M48 -51A36 36 0 1 0 49 -51Z'],
    ['a', 'M29 4A36 36 0 1 0 30 4Z'],
    ['a', 'M-29 4A36 36 0 1 0 -28 4Z'],
    ['a', 'M-48 -51A36 36 0 1 0 -47 -51Z'],
    ['b', 'M0-26A26 26 0 1 0 1-26Z']
  ],
  tree: [
    ['c', 'M-10 20H10V92H-10Z'],
    ['a', 'M0-92C46-92 62-58 52-36C86-20 72 36 30 32H-30C-72 36-86-20-52-36C-62-58-46-92 0-92Z']
  ],
  fire: [
    ['a', 'M4-92C10-50 62-30 62 24A62 62 0 0 1-62 24C-62-6-40-18-36-46C-20-36-14-26-14-14C6-34 10-62 4-92Z'],
    ['b', 'M2-4C10 14 32 24 30 48A30 30 0 0 1-30 48C-30 30-6 26 2-4Z']
  ],
  bird: [
    ['a', 'M-90-10C-50-60-14-44 0-8C20-52 58-64 92-40C52-34 40 6 10 26C-6 38-30 36-44 22C-30 18-24 10-26 2C-46-16-66-18-90-10Z']
  ],
  butterfly: [
    [
      'a',
      'M-4 0C-30-80-96-76-84-24C-80 0-50 8-32 8C-70 20-62 72-34 66C-16 62-6 34-4 14ZM4 0C30-80 96-76 84-24C80 0 50 8 32 8C70 20 62 72 34 66C16 62 6 34 4 14Z'
    ],
    ['c', 'M-4-30H4V50H-4Z']
  ],
  car: [
    ['a', 'M-92 34V4C-92-8-78-10-62-12L-36-46H26L56-12C80-10 92-4 92 12V34Z'],
    ['b', 'M-46-14L-28-36H-6V-14ZM4-36H20L40-14H4Z'],
    ['c', 'M-54 18A20 20 0 1 0-53 18ZM52 18A20 20 0 1 0 53 18Z']
  ],
  train: [
    ['a', 'M-92-46H52C80-46 92-10 92 30H-92Z'],
    ['b', 'M-78-30H-50V-6H-78ZM-38-30H-10V-6H-38ZM2-30H30V-6H2ZM42-30H54C66-28 72-18 76-6H42Z'],
    ['c', 'M-70 34A13 13 0 1 0-69 34ZM-24 34A13 13 0 1 0-23 34ZM22 34A13 13 0 1 0 23 34ZM66 34A13 13 0 1 0 67 34Z']
  ],
  plane: [['a', 'M-88-40L-66-40L-46-12H-8L-40-70H-18L36-12H66C96-12 96 14 66 14H36L-18 72H-40L-8 14H-62L-78 14Z']],
  boat: [
    ['c', 'M-4-88H4V30H-4Z'],
    ['a', 'M10-80C60-40 66-6 66 16H10Z'],
    ['b', 'M-10-60C-40-34-56-8-60 16H-10Z'],
    ['a', 'M-88 32H88L62 74H-62Z']
  ],
  bike: [
    ['a', 'M-54 0A38 38 0 1 0-53 0ZM54 0A38 38 0 1 0 55 0Z'],
    ['c', 'M-54 14A24 24 0 1 0-53 14ZM54 14A24 24 0 1 0 55 14Z'],
    [
      'b',
      'M-58 36L-26-24H22L18-42H40V-34H30L58 36L50 40L24-14L0 40H-56ZM-18-14L-42 30H-6ZM-10-14L4 24L18-14ZM-38-38H-10V-30H-38Z'
    ]
  ],
  phone: [
    ['c', 'M-46-92H46Q54-92 54-82V82Q54 92 46 92H-46Q-54 92-54 82V-82Q-54-92-46-92Z'],
    ['a', 'M-44-74H44V66H-44Z'],
    ['b', 'M-30-46H22V-28H-30ZM-22-16H30V2H-22ZM-30 14H8V32H-30Z']
  ],
  clock: [
    ['a', 'M0-88A88 88 0 1 0 1-88Z'],
    ['b', 'M0-70A70 70 0 1 0 1-70Z'],
    ['c', 'M-5-54H5V-4L40 18L34 28L-5 6Z']
  ],
  door: [
    ['c', 'M-60-92H60V92H-60Z'],
    ['a', 'M-46-78H46V92H-46Z'],
    ['b', 'M-32-62H-6V-8H-32ZM8-62H34V-8H8ZM-32 8H-6V72H-32ZM8 8H34V72H8Z']
  ],
  key: [
    ['a', 'M-46-40A40 40 0 1 0-10 14H60V38H76V14H90V-6H-10A40 40 0 0 0-46-40Z'],
    ['c', 'M-46-14A14 14 0 1 0-45-14Z']
  ],
  letter: [
    ['a', 'M-90-58H90V60H-90Z'],
    ['b', 'M-90-58H90L0 18Z'],
    ['c', 'M0-4C-30-24-24-46-10-46C-4-46 0-40 0-36C0-40 4-46 10-46C24-46 30-24 0-4Z']
  ],
  crown: [
    ['a', 'M-84 52L-92-46L-44-4L0-72L44-4L92-46L84 52Z'],
    ['b', 'M-84 62H84V80H-84Z'],
    ['c', 'M0 8A12 12 0 1 0 1 8ZM-48 18A9 9 0 1 0-47 18ZM48 18A9 9 0 1 0 49 18Z']
  ],
  ring: [
    ['a', 'M0-26A56 56 0 1 0 1-26ZM0-8A38 38 0 1 1-1-8Z'],
    ['b', 'M-34-70L-18-90H18L34-70L0-28Z']
  ],
  book: [
    ['a', 'M-92-58C-60-72-24-68 0-50C24-68 60-72 92-58V60C60 48 24 52 0 70C-24 52-60 48-92 60Z'],
    ['b', 'M-78-42C-54-50-26-46-8-32V50C-28 40-54 38-78 44ZM78-42C54-50 26-46 8-32V50C28 40 54 38 78 44Z']
  ],
  camera: [
    ['c', 'M-34-66H34L46-44H-46Z'],
    ['a', 'M-90-46H90V64H-90Z'],
    ['b', 'M0-32A40 40 0 1 0 1-32Z'],
    ['c', 'M0-14A22 22 0 1 0 1-14ZM62-32H78V-20H62Z']
  ],
  cup: [
    ['a', 'M-64-34H44V34C44 62 24 74-10 74C-44 74-64 62-64 34Z'],
    ['a', 'M44-20H60C90-20 90 38 44 40V26C68 24 68-6 44-6Z'],
    ['b', 'M-40-50C-56-66-24-74-38-92H-28C-14-74-46-66-30-50ZM-6-50C-22-66 10-74-4-92H6C20-74-12-66 4-50Z']
  ],
  glass: [
    ['b', 'M-40-42H40L34-20C28 6 12 14 0 14C-12 14-28 6-34-20Z'],
    [
      'a',
      'M-48-88H48L42-20C36 14 18 24 6 26V70H36V84H-36V70H-6V26C-18 24-36 14-42-20ZM-36-76L-32-22C-28 4-12 12 0 12C12 12 28 4 32-22L36-76Z'
    ]
  ],
  note: [['a', 'M-34-70L70-90V46A28 24 0 1 1 52 24V-42L-16-28V62A28 24 0 1 1-34 40Z']],
  mic: [
    ['a', 'M0-92A34 34 0 0 1 34-58V-6A34 34 0 0 1-34-6V-58A34 34 0 0 1 0-92Z'],
    ['b', 'M-34-52H34V-40H-34ZM-34-28H34V-16H-34Z'],
    ['c', 'M-56-10H-44C-44 44 44 44 44-10H56C56 40 28 46 6 50V76H34V88H-34V76H-6V50C-28 46-56 40-56-10Z']
  ],
  guitar: [
    ['c', 'M34-92L58-68L6-12L-10-28Z'],
    ['a', 'M-2-32C16-28 22-10 30 0C44 20 24 34 20 52C10 92-46 92-66 60C-86 30-66 0-40-2C-22-4-20-34-2-32Z'],
    ['b', 'M-20 14A18 18 0 1 0-19 14Z']
  ],
  house: [
    ['a', 'M-66-10H66V80H-66Z'],
    ['b', 'M0-88L94-6H-94Z'],
    ['c', 'M-16 26H16V80H-16ZM30 10H52V34H30ZM-52 10H-30V34H-52Z']
  ],
  gift: [
    ['a', 'M-76-10H76V82H-76Z'],
    ['b', 'M-86-38H86V-10H-86ZM-12-38H12V82H-12Z'],
    ['c', 'M0-38C-60-40-56-92-26-84C-10-78-2-56 0-38C2-56 10-78 26-84C56-92 60-40 0-38Z']
  ],
  eye: [
    ['b', 'M-94 0C-50-62 50-62 94 0C50 62-50 62-94 0Z'],
    ['a', 'M0-38A38 38 0 1 0 1-38Z'],
    ['c', 'M0-18A18 18 0 1 0 1-18Z']
  ],
  lips: [
    ['a', 'M-92-4C-60-40-30-50 0-28C30-50 60-40 92-4C50 50-50 50-92-4Z'],
    ['c', 'M-76-4C-40-10-20-14 0-6C20-14 40-10 76-4C40 8-40 8-76-4Z']
  ],
  hand: [
    [
      'a',
      'M-44 88L-58 20L-88-18C-94-32-78-42-68-32L-46-8V-72C-46-88-26-88-26-72V-20V-84C-26-98-4-98-4-84V-20V-78C-4-92 18-92 18-78V-14V-60C18-74 38-74 38-60V20C38 50 34 66 30 88Z'
    ]
  ],
  balloon: [
    ['c', 'M-2 50C14 66-14 76 2 96H-4C-20 78 6 68-6 50Z'],
    ['a', 'M0-90C46-90 62-54 52-20C44 14 18 38 8 44L14 54H-14L-8 44C-18 38-44 14-52-20C-62-54-46-90 0-90Z'],
    ['b', 'M-34-52C-30-68-20-74-8-76L-6-66C-16-64-22-60-26-48Z']
  ],
  umbrella: [
    ['c', 'M-4-20H4V66C4 96-40 96-40 66H-32C-32 86-4 86-4 66Z'],
    ['a', 'M0-84C56-84 90-44 92 2C76-14 56-14 46 2C34-14 12-14 0 2C-12-14-34-14-46 2C-56-14-76-14-92 2C-90-44-56-84 0-84Z']
  ],
  coin: [
    ['a', 'M0-80A80 80 0 1 0 1-80Z'],
    ['b', 'M0-60A60 60 0 1 0 1-60Z'],
    [
      'a',
      'M-8-42H8V-32C34-28 34-8 34-8H16C14-18-16-20-16-10C-16 6 36-4 36 22C36 36 24 42 8 44V54H-8V44C-34 40-36 20-36 20H-18C-14 32 18 32 18 22C18 6-34 16-34-10C-34-24-22-30-8-32Z'
    ]
  ],
  cake: [
    ['c', 'M-4-88H4V-46H-4Z'],
    ['b', 'M0-98C10-84 8-78 0-76C-8-78-10-84 0-98Z'],
    ['a', 'M-76-46H76V80H-76Z'],
    ['b', 'M-76-46H76V-14C62 8 48 8 38-10C26 12 12 12 0-10C-12 12-26 12-38-10C-48 8-62 8-76-14Z']
  ],
  globe: [
    ['a', 'M0-86A86 86 0 1 0 1-86Z'],
    [
      'b',
      'M-50-50C-20-70 10-58 4-36C-2-20-30-24-30-4C-30 18-60 16-72-8C-72-26-64-40-50-50ZM20 0C46-14 70 2 66 24C58 50 34 66 22 54C10 42 24 26 10 14Z'
    ]
  ],
  lock: [
    ['c', 'M-46-14V-40C-46-102 46-102 46-40V-14H28V-40C28-78-28-78-28-40V-14Z'],
    ['a', 'M-68-16H68V82H-68Z'],
    ['b', 'M0 10A15 15 0 0 1 8 38V60H-8V38A15 15 0 0 1 0 10Z']
  ],
  bulb: [
    ['a', 'M0-90C46-90 66-54 56-20C50 4 28 14 26 40H-26C-28 14-50 4-56-20C-66-54-46-90 0-90Z'],
    ['c', 'M-24 48H24V60H-24ZM-20 66H20V78H-20ZM-10 82H10V92H-10Z'],
    ['b', 'M-26-24L-10-34L0-18L10-34L26-24L8 36H-8Z']
  ],
  shoe: [
    ['a', 'M-86-50C-60-34-40-52-30-60C-10-14 20 0 60 6C86 10 92 22 92 42H-86Z'],
    ['b', 'M-90 46H94V64H-90Z'],
    ['c', 'M-18-34L2-46L8-38L-10-26ZM-2-14L18-26L24-18L6-6Z']
  ],
  candle: [
    ['a', 'M-22-20H22V88H-22Z'],
    ['b', 'M0-86C24-54 20-34 0-30C-20-34-24-54 0-86Z'],
    ['c', 'M-2-32H2V-20H-2Z']
  ],
  smile: [
    ['a', 'M0-86A86 86 0 1 0 1-86Z'],
    ['c', 'M-32-34A11 14 0 1 0-31-34ZM32-34A11 14 0 1 0 33-34ZM-50 10H50C44 64-44 64-50 10Z']
  ],
  dress: [
    ['a', 'M-30-86L-18-50H18L30-86L40-80L28-22L74 78C30 94-30 94-74 78L-28-22L-40-80Z'],
    ['b', 'M-28-26H28V-12H-28Z']
  ],
  cap: [
    ['a', 'M0-58L94-14L0 30L-94-14Z'],
    ['b', 'M-50 14L0 38L50 14V48C24 68-24 68-50 48Z'],
    ['c', 'M78-20H84V42L90 62H72L78 42Z']
  ],
  wave: [
    ['a', 'M-96 40C-60 44-46 10-40-14C-28-60 36-74 66-34C44-46 20-34 22-10C24 20 60 40 96 38V74H-96Z'],
    ['b', 'M-78 58C-40 60-28 40-20 18C-12 44 14 60 60 60Z']
  ],
  dream: [
    ['a', 'M-52 26A34 34 0 0 1-48-40A44 44 0 0 1 34-54A32 32 0 0 1 58 26Z'],
    ['a', 'M-50 42A14 14 0 1 0-49 42ZM-78 72A8 8 0 1 0-77 72Z'],
    ['b', 'M-34-30H-4V-22L-22 0H-4V8H-34V0L-16-22H-34ZM8-20H30V-14L18 2H30V8H8V2L20-14H8Z']
  ]
};
/* 出场方式：pop 在词的旁边弹出；cross 从画面一侧穿到另一侧；fall 许多个往下落；rise 许多个往上飘 */
const WORDS = [
  ['crack', 'pop', /^(heartbreak\w*|heartbroken)$/, /心碎|伤心/],
  ['heart', 'rise', /^(love[sdr]?|loving|lovers?|hearts?|darling|sweethearts?|valentine|adore)$/, /爱|心脏|心跳/],
  ['lips', 'pop', /^(kiss\w*|lips?|lipstick)$/, /吻|亲吻|嘴唇/],
  ['flake', 'fall', /^(snow\w*|winter|december|ice|icy|frozen|freez\w*|christmas)$/, /雪|冬|冰|圣诞/],
  ['drop', 'fall', /^(rain\w*|tears?|cry|cries|cried|crying|storm\w*|weep\w*)$/, /雨|泪|哭/],
  ['umbrella', 'pop', /^umbrellas?$/, /伞/],
  ['leaf', 'fall', /^(autumn|fall|leaf|leaves|september|october|november)$/, /秋|落叶/],
  [
    'flower',
    'pop',
    /^(flowers?|roses?|bloom\w*|daisy|daisies|lil(y|ies)|spring|garden\w*|petals?|bouquet|lavender)$/,
    /花|玫瑰|春天/
  ],
  ['tree', 'pop', /^(trees?|forests?|woods|branches)$/, /树|森林/],
  ['star', 'fall', /^(stars?|starlight|wish\w*|shine|shining|sparkl\w*|glitter\w*|shimmer\w*)$/, /星|闪耀|愿望/],
  ['moon', 'pop', /^(moon\w*|nights?|midnight|tonight|evening)$/, /月亮|月光|夜/],
  ['sun', 'pop', /^(sun\w*|summer\w*|morning|daylight|dawn|august|july|june)$/, /太阳|阳光|夏|清晨|黎明/],
  ['cloud', 'cross', /^(clouds?|sky|skies|heaven\w*)$/, /云|天空|天堂/],
  ['bolt', 'pop', /^(lightning|thunder|electric|shock\w*|power)$/, /闪电|雷/],
  ['fire', 'pop', /^(fires?|burn\w*|flames?|hot|matches|ashes|smoke|blaz\w*)$/, /火|燃烧|烧/],
  ['bird', 'cross', /^(birds?|fly|flying|flew|wings?|freedom|ravens?|doves?)$/, /鸟|飞|翅膀/],
  ['butterfly', 'cross', /^butterfl(y|ies)$/, /蝴蝶/],
  ['bike', 'cross', /^(bikes?|bicycles?)$/, /自行车|单车/],
  ['train', 'cross', /^(trains?|railroad|station)$/, /火车|列车/],
  ['plane', 'cross', /^(planes?|airplanes?|airport|flights?|jet)$/, /飞机|机场|航班/],
  ['boat', 'cross', /^(boats?|ships?|sail\w*)$/, /船|航行/],
  [
    'car',
    'cross',
    /^(cars?|driv\w*|drove|truck|highway|freeway|headlights?|wheel|road|roads|ride|riding|backseat|passenger)$/,
    /车|开车|公路|兜风/
  ],
  ['wave', 'pop', /^(oceans?|seas?|waves?|beach\w*|shore|tide|swim\w*|rivers?|drown\w*)$/, /海|浪|沙滩|河/],
  ['phone', 'pop', /^(phones?|call|calls|called|calling|text|texts|texted|dial\w*|voicemail|telephone)$/, /电话|短信|来电/],
  ['letter', 'pop', /^(letters?|mail|envelope|wrote|write|writing|written|postcards?|pen)$/, /信|写/],
  [
    'clock',
    'pop',
    /^(time|times|clocks?|hours?|minutes?|late|forever|always|yesterday|tomorrow|wait\w*|seconds?|o'clock)$/,
    /时间|时钟|永远|等待|昨天|明天|小时/
  ],
  ['door', 'pop', /^(doors?|knock\w*|doorway|porch|hallway)$/, /门|敲/],
  ['key', 'pop', /^(keys?|unlock\w*)$/, /钥匙/],
  ['lock', 'pop', /^(locks?|locked|secrets?|cage\w*|prison)$/, /锁|秘密/],
  ['house', 'pop', /^(homes?|house\w*|neighborhood|town|hometown|street|room|bedroom)$/, /家乡|回家|房子|小镇|街/],
  ['book', 'pop', /^(books?|stor(y|ies)|pages?|school|class|chapter|read|reading|library|teacher)$/, /书|故事|学校|上学|课/],
  ['cap', 'pop', /^(graduat\w*|college|diploma|senior|freshman)$/, /毕业|大学/],
  [
    'camera',
    'pop',
    /^(pictures?|photos?|photographs?|camera|polaroids?|flash\w*|film|movies?|memor(y|ies)|remember\w*)$/,
    /照片|相机|记得|回忆|电影/
  ],
  ['glass', 'pop', /^(wine|champagne|drink\w*|drunk|bar|toast|whiskey|glass|bottles?|party|parties|cheers)$/, /酒|干杯|派对|喝/],
  ['cup', 'pop', /^(coffee|tea|cafe|breakfast)$/, /咖啡|茶/],
  ['note', 'rise', /^(songs?|sing\w*|sang|music|melod(y|ies)|radio|tune|band|play|playing)$/, /歌|唱|音乐/],
  ['guitar', 'pop', /^(guitars?|strings)$/, /吉他/],
  ['mic', 'pop', /^(microphone|mic|loud|scream\w*|shout\w*|stage|crowd)$/, /话筒|尖叫|舞台/],
  ['shoe', 'pop', /^(shoes?|sneakers?|heels|run|running|ran|walk\w*|steps?|feet)$/, /鞋|跑|走路/],
  ['dress', 'pop', /^(dress\w*|gown|wedding|dance|dances|danced|dancing|bride)$/, /裙|舞|婚礼/],
  ['ring', 'pop', /^(rings?|diamonds?|marr(y|ied|iage)|wife|husband|jewel\w*)$/, /戒指|钻石|结婚|嫁/],
  ['crown', 'pop', /^(crowns?|king|kings|queens?|princess|prince|castle|kingdom|throne)$/, /王冠|国王|女王|公主|王子|城堡/],
  ['coin', 'fall', /^(money|cash|gold|golden|rich|dollars?|million\w*)$/, /钱|金/],
  ['gift', 'pop', /^(gifts?|presents?|surprise\w*)$/, /礼物|惊喜/],
  ['cake', 'pop', /^(birthdays?|cake|candles)$/, /生日|蛋糕/],
  ['balloon', 'rise', /^(balloons?|carnival|celebrat\w*)$/, /气球|庆祝/],
  ['globe', 'pop', /^(world|earth|universe|planet)$/, /世界|地球|宇宙/],
  ['eye', 'pop', /^(eyes?|see|saw|look|looks|looked|looking|stare\w*|watch\w*|blind)$/, /眼|看见|凝视/],
  ['hand', 'pop', /^(hands?|hello|goodbye|bye|wave|waved|waving|hold|holding|held|touch\w*|fingers?)$/, /手|再见|你好|告别/],
  ['dream', 'pop', /^(dream\w*|sleep\w*|asleep|bed|pillow|awake|wake)$/, /梦|睡|醒/],
  ['smile', 'pop', /^(smil\w*|laugh\w*|happy|happiness|joke\w*|fun|funny)$/, /笑|快乐|幸福/],
  ['bulb', 'pop', /^(lights?|lamp|glow\w*|idea|neon|bright)$/, /灯|光|主意/]
];
/* 词本身的动作：意思是“坠落”的词就掉下来，“旋转”的词就转一圈 */
const MOVES = [
  ['split', /^(broke|broken|break\w*|ruin\w*|tear|torn|crash\w*|shatter\w*|apart|split|crack\w*)$/],
  ['drop', /^(fall|falls|falling|fell|down|drop\w*|sink\w*|low|under|rain\w*)$/],
  ['rise', /^(up|rise|rising|rose|fly|flying|high|higher|above|climb\w*|lift\w*|over)$/],
  ['shake', /^(shak\w*|trembl\w*|scared|afraid|fear|nervous|crazy|mad|cold|earthquake|scream\w*|loud)$/],
  ['dash', /^(run|running|ran|fast|faster|rush\w*|go|going|chas\w*|drive|driving|speed\w*|race\w*)$/],
  ['spin', /^(turn|turns|turned|turning|spin\w*|around|round|dance|dancing|danced|twist\w*|dizzy)$/],
  ['grow', /^(big|bigger|never|always|forever|all|every|everything|huge|now|love)$/],
  ['shrink', /^(small|little|tiny|quiet\w*|whisper\w*|alone|lonely|nothing)$/],
  ['fade', /^(gone|fade\w*|ghost\w*|leave|leaving|left|lost|lose|goodbye|disappear\w*|forget\w*|forgot\w*|vanish\w*|away)$/],
  ['sway', /^(sway\w*|slow|slowly|drift\w*|float\w*|breeze|wind|swing\w*|drunk|dream\w*)$/]
];
/* 沉重的内容不放可爱的小图标，画面也选安静的 */
const SOLEMN = /\b(die[sd]?|dead|death|dying|funeral|graves?|coffin|buried|suicide|kill\w*|cemetery|casket|passed away)\b/i,
  SOLEMN_ZH = /死|葬|墓|自杀|去世|离世|逝去/;

const ICON_ZH = {
  heart: '爱心',
  crack: '心碎',
  star: '星星',
  moon: '月亮',
  sun: '太阳',
  cloud: '云',
  bolt: '闪电',
  drop: '雨滴',
  flake: '雪花',
  leaf: '落叶',
  flower: '花',
  tree: '树',
  fire: '火',
  bird: '鸟',
  butterfly: '蝴蝶',
  car: '汽车',
  train: '火车',
  plane: '飞机',
  boat: '船',
  bike: '自行车',
  phone: '手机',
  clock: '时钟',
  door: '门',
  key: '钥匙',
  lock: '锁',
  letter: '信',
  crown: '王冠',
  ring: '戒指',
  book: '书',
  cap: '学士帽',
  camera: '相机',
  cup: '咖啡',
  glass: '酒杯',
  note: '音符',
  mic: '话筒',
  guitar: '吉他',
  house: '房子',
  gift: '礼物',
  cake: '蛋糕',
  balloon: '气球',
  candle: '蜡烛',
  eye: '眼睛',
  lips: '嘴唇',
  hand: '挥手',
  smile: '笑脸',
  umbrella: '雨伞',
  coin: '金币',
  globe: '地球',
  bulb: '灯泡',
  shoe: '鞋',
  dress: '裙子',
  wave: '海浪',
  dream: '梦'
};
const paths = {};
function icon(n, x, y, r, col, rot = 0, sx = 1) {
  const q = paths[n] || (paths[n] = ICON[n].map(([c, d]) => [c, new Path2D(d)]));
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale((r / 100) * sx, r / 100);
  for (const [c, p] of q) {
    g.fillStyle = col[c];
    g.fill(p, 'evenodd');
  }
  g.restore();
}
/* 每种图标自己的小动作 */
const ACT = {
  heart: 'beat',
  crack: 'shake',
  phone: 'shake',
  clock: 'tick',
  bolt: 'shake',
  fire: 'flick',
  sun: 'spin',
  star: 'spin',
  globe: 'swing',
  eye: 'blink',
  hand: 'wave',
  dress: 'swing',
  umbrella: 'swing',
  flower: 'grow',
  tree: 'swing',
  lips: 'beat',
  bulb: 'flick',
  wave: 'swing',
  guitar: 'swing',
  note: 'swing',
  shoe: 'hop',
  candle: 'flick'
};
function popIcon(n, x, y, r, col, a, t, b) {
  if (a < 0) return;
  let s = back(a / 0.3),
    rot = Math.sin(t * 1.7) * 0.05,
    sx = 1;
  const k = ACT[n];
  if (k === 'beat') s *= 1 + 0.16 * b.p;
  else if (k === 'shake') rot += Math.sin(t * 46) * 0.13 * b.p;
  else if (k === 'spin') rot = t * 0.5;
  else if (k === 'swing') rot = Math.sin(b.x * Math.PI) * 0.16;
  else if (k === 'wave') rot = Math.sin(t * 9) * 0.22;
  else if (k === 'tick') rot = (b.i % 2 ? 1 : -1) * 0.09 * (1 - b.p);
  else if (k === 'flick') s *= 1 + 0.05 * Math.sin(t * 19) + 0.06 * b.p;
  else if (k === 'hop') y -= r * 0.3 * b.p;
  else if (k === 'grow') {
    s *= 0.75 + 0.25 * out(a / 1.2);
    rot = (1 - out(a / 1.2)) * -0.8;
  }
  if (k === 'blink' && b.p > 0.82) {
    g.save();
    g.translate(x, y);
    g.scale(1, 0.15);
    icon(n, 0, 0, r * s, col, 0);
    g.restore();
    return;
  }
  icon(n, x, y, r * Math.max(0.01, s), col, rot, sx);
}
/* 铺满画面的几种：穿过、落下、上升。画在歌词后面 */
function flow(m, t, end, col, b) {
  const W = cv.width,
    H = cv.height,
    a = t - m.t,
    land = W > H;
  if (a < 0) return;
  const life = Math.max(0.6, end - m.t),
    vis = out(a / 0.4) * clamp((end - t) / 0.3);
  g.save();
  if (m.mode === 'cross') {
    const p = a / Math.max(2.6, life),
      r = H * (land ? 0.13 : 0.075),
      n = m.id === 'bird' || m.id === 'butterfly' || m.id === 'cloud' ? 3 : 1,
      sky = n === 3 || m.id === 'plane';
    for (let i = 0; i < n; i++) {
      const x = -r * 1.3 + (W + r * 2.6) * p - i * r * 2.4,
        y = (sky ? H * (0.13 + 0.07 * i) : H * 0.87) + Math.sin(t * 5 + i) * r * (sky ? 0.18 : 0.05);
      icon(
        m.id,
        x,
        y,
        r * (1 - 0.2 * i),
        col,
        m.id === 'bird' || m.id === 'butterfly' ? Math.sin(t * 11 + i) * 0.2 : m.id === 'plane' ? -0.08 : 0,
        1
      );
    }
  } else {
    const n = land ? 20 : 16,
      up = m.mode === 'rise';
    g.globalAlpha *= 0.75 * vis;
    for (let i = 0; i < n; i++) {
      const sp = 0.22 + 0.2 * rnd(i + 3),
        p = (rnd(i + 11) + a * sp) % 1,
        r = Math.min(W, H) * (0.022 + 0.03 * rnd(i + 7)) * (1 + 0.12 * b.p),
        side = i % 2 ? rnd(i) * 0.3 : 1 - rnd(i) * 0.3,
        x = W * side + Math.sin(t * 1.4 + i) * r,
        y = up ? H * (1.08 - 1.16 * p) : H * (-0.08 + 1.16 * p);
      icon(m.id, x, y, r, col, m.id === 'drop' || m.id === 'heart' ? 0 : Math.sin(t + i) * 0.5 + (m.id === 'leaf' ? t : 0));
    }
  }
  g.restore();
}
