/* 回归测试：读歌词、改歌词、改时间、存字幕，还有页面和代码对不对得上。不用装东西，在项目根目录运行 node test/run.js
   只测数据，不测画面。以后修了什么问题，在这里加一条，免得又坏回去 */
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  root = path.join(__dirname, '..');
const FILES = [
  'core/util',
  'core/bus',
  'core/state',
  'song/lyrics',
  'song/formats',
  'song/part',
  'song/timing',
  'song/edit',
  'song/merge',
  'song/sections',
  'song/subs',
  'song/check',
  'song/scribe',
  'song/online',
  'song/compare',
  'picture/clip',
  'picture/meaning'
];
const source = f => fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8');
/* 每条测试都用一份全新的环境 */
function fresh() {
  const c = vm.createContext({ console, Intl, TextDecoder, structuredClone, setTimeout, clearTimeout });
  vm.runInContext(
    `var window = globalThis, dur = 60, pos = 0, onsets = [], commit = () => {}, now = () => pos;
     ${FILES.map(source).join('\n')}
     /* 和 flow/song.js 放歌词时一样：先读，再和原来的对照 */
     function put(t) { S.text = t; S.lines = parse(t); settle(false); }
     function again(t, how = S.zhAs) {
       const L = parse(t, how), own = S.text, M = mergeLines(S.lines, L, true, parse(own, how));
       S.lines = M.lines; S.text = t; settle(false); return M;
     }
     const times = () => S.lines.map(x => x.t == null ? null : +x.t.toFixed(2));`,
    c
  );
  return code => vm.runInContext(code, c);
}
let bad = 0,
  n = 0;
function test(name, fn) {
  n++;
  try {
    fn(fresh());
    console.log('  通过  ' + name);
  } catch (e) {
    bad++;
    console.log('  没过  ' + name + '\n        ' + e.message);
  }
}
const same = (a, b) => {
  const [x, y] = [JSON.stringify(a), JSON.stringify(b)];
  if (x !== y) throw Error(`得到 ${x}，应该是 ${y}`);
};
test('SRT 同语多行保留正文和换行，关闭译文也不丢字', $ => {
  const s = '1\n00:00:01,000 --> 00:00:04,000\n第一行\n第二行\n第三行';
  $('put(' + JSON.stringify(s) + ')');
  same($('S.lines[0].text'), '第一行第二行第三行');
  same($('SUBS.srt.make(subLines(null,false)).trim()'), s);
  same($('SUBS.yrc.make(subLines(null,true)).includes("三")'), true);
});
test('VTT 同语换行、双语译文和显式分隔', $ => {
  const v = 'WEBVTT\n\n00:01.000 --> 00:03.000\n<b>first</b>\nnext\n\n00:04.000 --> 00:05.000\nHello\n你好\n\n00:06.000 --> 00:09.000\n原文 | 注释';
  same($('parse(' + JSON.stringify(v) + ').map(x=>[x.text,x.tr])'), [['first next',''],['Hello','你好'],['原文','注释']]);
});
test('只导出片段，片段外的超时和估时不干扰当前片段', $ => {
  $("put('[00:01]开始\\n[00:12]中间\\n[01:08]超时'); S.est=true; S.lines[0].heard=true");
  same($('checkUp({a:0,b:10}).some(x=>x.k==="out")'), false);
  same($('estimatedIn({a:0,b:10})'), false);
  same($('estimatedIn(null)'), true);
});
test('多行字幕可指定同语译文或中英混唱正文', $ => {
  const read = (v, mode) => $('parse(' + JSON.stringify('00:00:01.000 --> 00:00:05.000\n'+v) + ',"'+mode+'").map(x=>[x.text,x.tr])');
  same(read('Hello\n你好','body'), [['Hello 你好','']]);
  same(read('原文\n注解','translation'), [['原文','注解']]);
});
test('原片时间包含截取起点，字和句一起移动，短片仍从零算', $ => {
  $("put('[00:12]两个字\\n[00:22]下一句'); S.seg={a:60,b:100}");
  same($('subLines({a:10,b:19},true,true).map(x=>[x.t,x.W[0].t])'), [[72,72]]);
  same($('subLines({a:10,b:19})[0].t'), 2);
  same($('subLines(null,true,true)[0].t'), 72);
  same($('subLines({a:13,b:14},true,true)[0].end'), 74);
});
test('临时挪一句不联动前后句，越界拒绝，保留整句结束时间', $ => {
  $("put('[00:01]开始\\n[00:04]第二句\\n[00:08]结束'); S.lines[1].e=7; build(); var oldSides=JSON.stringify([S.lines[0],S.lines[2]])");
  same($('moveSingle(1,0.1)'), true);
  same($('times()'), [1,4.1,8]);
  same($('S.lines[1].e'),7.1);
  same($('build();moveSingle(1,1)'),false);
  same($('moveSingle(1,-4)'),false);
  same($('JSON.stringify([S.lines[0],S.lines[2]])===oldSides'),true);
});
test('副歌首尾可分别选择，当前句去重，自动结束不越过时长', $ => {
  $("put('[00:01]开始\\n[00:04]第一次\\n[00:12]中段\\n[00:30]第二次'); show[1].cho=show[3].cho=true");
  same($('clipStarts(13,15).map(x=>x.i)'),[1,3,2]);
  same($('clipStarts(5,15).map(x=>x.i)'),[1,3]);
  same($('lastInClip(1,15)'),2);
  same($('lastInClip(3,15)'),3);
});
const LRC = '[00:03.00]清晨的风吹过山岗\\n[00:08.00]我把心事写在信纸上\\n[00:13.00]远方的你是否也一样\\n[00:18.00]等一场雨落在窗旁';

test('重新放时间改过的 LRC，用新时间', $ => {
  $(`put('${LRC}')`);
  same($(`again('${LRC}'.replace('00:08.00', '00:09.50')).moved`), 1);
  same($('times()'), [3, 9.5, 13, 18]);
});
test('时间没改的句子，保留自己调过的', $ => {
  $(`put('${LRC}'); S.lines[1].t += 0.4; S.lines[1].wt = S.lines[1].wt.map(t => t + 0.4); build()`);
  $(`again('${LRC}'.replace('00:18.00', '00:19.00'))`);
  same($('times()'), [3, 8.4, 13, 19]);
});
test('只改了一个字，别的句子时间不动，这一句重新听', $ => {
  $(`put('${LRC}')`);
  same($(`[...again('${LRC}'.replace('远方', '远处')).redo]`), [2]);
  same($('times()'), [3, 8, 13, 18]);
});
test('整句挪动时，每个字跟着一起挪', $ => {
  $(`put('${LRC}')`);
  const a = $('S.lines[1].wt.map(t => t - S.lines[1].t)');
  $(`again('${LRC}'.replace('00:08.00', '00:08.50'))`);
  same(
    $('S.lines[1].wt.map(t => t - S.lines[1].t)').map(t => t.toFixed(3)),
    a.map(t => t.toFixed(3))
  );
});
test('SRT 只改了结束时间，也算改了', $ => {
  $(`var A = '1\\n00:00:03,000 --> 00:00:06,000\\n清晨的风\\n\\n2\\n00:00:08,000 --> 00:00:11,000\\n我把心事写在信纸上\\n'; put(A)`);
  $(`again(A.replace('11,000', '12,500'))`);
  same($('S.lines[1].e'), 12.5);
});
test('同一个时间的三行，一行都不丢', $ => {
  same(
    $(`parse('[00:01.00]君を見つけた\\n[00:01.00]kimi wo mitsuketa\\n[00:01.00]找到了你\\n[00:05.00]次の行').map(x => [x.text, x.tr])`),
    [
      ['君を見つけた', 'kimi wo mitsuketa / 找到了你'],
      ['次の行', '']
    ]
  );
});
test('作词作曲写成 0 秒，不会混进译文，也不会吞掉第一句', $ => {
  same(
    $(
      `parse('[00:00.00]晴天 - 某人\\n[00:00.00]作词：甲\\n[00:00.00]作曲：乙\\n[00:00.00]第一句\\n[00:05.00]第二句').map(x => [x.text, x.tr])`
    ),
    [
      ['第一句', ''],
      ['第二句', '']
    ]
  );
});
const MIX = 'Baby tell me why you go\\n我还在原地等着你\\nNever let the music stop\\n转身就是另一个世界';
test('一句英文一句中文：默认当译文，说了是唱的就各算一句', $ => {
  same($(`parse('${MIX}').length`), 2);
  same($(`parse('${MIX}', 'sung').map(x => [x.text, x.tr])`).length, 4);
  same($(`[zhAsNow('${MIX}'), zhAsNow('${MIX}', 'sung'), zhAsNow('全是中文\\n还是中文')]`), ['tr', 'sung', '']);
});
test('多数是中文、夹几句英文的歌，中文不会被当成译文', $ => {
  same(
    $(`parse('清晨的风\\nBaby come with me\\n我在等你\\n远方的路\\nNever say goodbye\\nOh my love tonight\\n星光落下\\n明天见').length`),
    8
  );
});
test('自己定的换行：改字、拆句、合并、替换以后还在原来的词前面', $ => {
  $(`put('[00:03.00]你说明天会很晴朗\\n[00:08.00]We sing it loud tonight'); setSel(0)`);
  $(`var q = takeBreaks('你说明天\\n会很晴朗\\n'); setText(q.text, q.br); thaw()`);
  same($('[S.lines[0].text, S.lines[0].br, withBreaks(S.lines[0])]'), ['你说明天会很晴朗', { 4: 1 }, '你说明天\n会很晴朗']);
  same($('[...S.lines[0].wt.keys()].length'), 8);
  $(`replaceAll('明天', '后来')`);
  same($('withBreaks(S.lines[0])'), '你说后来\n会很晴朗');
  $(`setSel(0); joinLine()`);
  same($('withBreaks(S.lines[0])'), '你说后来\n会很晴朗 We sing it loud tonight');
  $(`splitLine(2)`);
  same($('S.lines.map(withBreaks)'), ['你说', '后来\n会很晴朗 We sing it loud tonight']);
});
test('换行处是标点或英文时，接回去不多空格也不少空格', $ => {
  same($(`takeBreaks('你好，\\n世界')`), { text: '你好，世界', br: { 2: 1 } });
  same($(`takeBreaks(' We sing \\n\\n it loud ')`), { text: 'We sing it loud', br: { 2: 1 } });
});
test('两列对照：没变的对得上，新加的是 -1，前后不乱', $ => {
  same($(`matchUp(['a', 'b', 'c'], ['a', 'x', 'c', 'b'])`), [0, -1, 2, -1]);
  same($(`matchUp([], ['a'])`), [-1]);
});
test('拖完重新听：开头定死，最后一个词不超过结尾，中间按比例收', $ => {
  const f = s => $(`fitIn(${s}).map(t => +t.toFixed(2))`);
  same(f('[1.3, 2, 3, 4], 1, 3'), [1, 1.67, 2.33, 3]);
  same(f('[0.8, 2, 3], 1, 5'), [1, 2, 3]);
  same(f('[0.8, 2, 3], 1, null'), [1, 2, 3]);
});
test('存成 TTML、YRC 再读回来，字和时间都一样', $ => {
  $(`put('[00:03.00]你说&明天会晴朗 | 第一句译文\\n[00:08.00]We sing it loud tonight\\n\\n[00:20.00]再见'); S.lines[1].who = 1; build()`);
  const W = $('S.lines.map(x => x.wt.map(t => +t.toFixed(2)))'),
    T = $('S.lines.map(x => x.text)');
  for (const [k, tr] of [
    ['ttml', '第一句译文'],
    ['yrc', '']
  ]) {
    const L = $(`parse(asLrc(SUBS.${k}.make(subLines(null))))`);
    same([L.map(x => x.text), L.map(x => x.wt.map(t => +t.toFixed(2))), L[0].tr], [T, W, tr]);
  }
  same($(`(SUBS.ttml.make(subLines(null)).match(/ttm:agent="v2"/g) || []).length`), 1);
});
test('逐字字幕里最后一个词：定过结尾的唱到结尾，没定过的最多 0.9 秒', $ => {
  const last = () => $(`(L => +(wordEnd(L, L.W.length - 1) - lastOf(L.W).t).toFixed(2))(subLines(null)[0])`);
  $(`put('[00:03.00]你好\\n[00:20.00]再见')`);
  same(last(), 0.9);
  $('S.lines[0].e = lastOf(S.lines[0].wt) + 2; build()');
  same(last(), 2);
});
test('自动挑动画：响的段落比安静的段落强烈，响度对调结果也对调', $ => {
  /* 画画要用到浏览器，这里只放空的 */
  $(`var peaks = [], MOTIONS = {}, LOOKS = {}, LAYOUTS = {}, SKIES = {}, SCENES = [{ en: /^$/, zh: /^$/, mood: 0 }];
    ${source('picture/combos')}
    ${source('picture/director')}`);
  $(`put('[00:01.00]窗外的灯还亮着\\n[00:05.00]我把杯子放桌上\\n\\n[00:20.00]列车开过第三站\\n[00:25.00]有人低头看手机')`);
  /* 前 15 秒响度是 a，后面是 b，看两段挑到的有多强烈 */
  const moods = (a, b) =>
    $(`peaks = Array.from({ length: 6000 }, (_, k) => (k < 1500 ? ${a} : ${b}));
      for (const x of S.lines) x.fx = null;
      build();
      [show[0], show[2]].map(x => COMBOS.find(c => c.id === x.fxa).mood)`);
  const [q, l] = moods(0.1, 0.9),
    [l2, q2] = moods(0.9, 0.1);
  same([l > q, l2 > q2], [true, true]);
});
test('挤在一起的词往后让开', $ => {
  same($(`apart([1, 1, 2, 1.5]).map(t => +t.toFixed(2))`), [1, 1.07, 2, 2.07]);
});
const picOf = "t => { const h = picsIn(t, '', toks(t))[0]; return h ? WORDS[h.k][0] : ''; }";
test('小图案按整个词配，不按单个字', $ => {
  const L = {
    火车穿过隧道: 'train',
    花光所有的运气: '',
    咖啡凉了还没喝完: 'cup',
    奶茶三分糖去冰: 'tea',
    我相信你: '',
    雨落在窗前: 'drop',
    地铁上的陌生人: 'metro',
    猫在窗台晒太阳: 'cat',
    马上就要毕业了: 'cap',
    'I miss the rain tonight': 'drop'
  };
  same($(`${JSON.stringify(Object.keys(L))}.map(${picOf})`), Object.values(L));
});
test('中文的字按词意动，只动那个词', $ => {
  const f = t => $(`((t, W) => movesIn(t, W).map((m, i) => (m ? W[i].w + m : '')).join(''))('${t}', toks('${t}'))`);
  same(
    [f('流星坠落在海里'), f('转身离开'), f('我飞快地跑'), f('falling down')],
    ['坠drop落drop', '转spin身spin离fade开fade', '跑dash', 'fallingdropdowndrop']
  );
});
test('词表里的图案都有图，出现的方式都有写法，同一个词不写两遍', $ => {
  const T = f => fs.readFileSync(path.join(root, f), 'utf8'),
    pics = [...T('lib/pictures.js').matchAll(/^  (\w+): \['/gm)].map(m => m[1]),
    puts = [...(T('js/picture/motifs.js').split('const PUTS')[1] + T('js/picture/weather.js')).matchAll(/^  (\w+): \{/gm)].map(m => m[1]),
    W = $('WORDS.map(w => [w[0], w[1], w[3]])'),
    M = $('MOVES.map(m => m[2])'),
    twice = A => A.filter((w, i) => A.indexOf(w) !== i);
  same(
    [
      W.filter(w => !pics.includes(w[0])).map(w => w[0]),
      pics.filter(p => !W.some(w => w[0] === p)),
      W.flatMap(w => w[1].split(' ')).filter(p => p && !puts.includes(p)),
      twice(W.flatMap(w => w[2].split(' '))),
      twice(M.flatMap(m => m.split(' ')))
    ],
    [[], [], [], [], []]
  );
});
test('片段的字幕不会超出片段', $ => {
  $(`put('${LRC}')`);
  for (const b of [8.12, 8.25, 9, 13.04])
    if ($(`subLines({ a: 4, b: ${b} }).some(x => x.end > ${b} - 4 + 1e-6 || x.t >= x.end || x.W.some(w => w.t > x.end))`))
      throw Error('片段到 ' + b + ' 秒时越界');
});
test('全部替换：时间不动，整句都是它的不清空', $ => {
  $(`put('${LRC}\\n[00:23.00]你')`);
  const a = $('JSON.stringify(S.lines.map(x => x.wt))');
  same($(`replaceAll('你', '妳')`).n, 2);
  same($('JSON.stringify(S.lines.map(x => x.wt))'), a);
  same($(`replaceAll('妳', '').left`), 1);
  same($('S.lines[2].text'), '远方的是否也一样');
});
test('替换里有特殊符号，按原样换', $ => {
  $(`put('[00:01.00]What (now)? $1')`);
  $(`replaceAll('(now)?', '$&')`);
  same($('S.lines[0].text'), 'What $& $1');
});
test('整首歌拉匀：头尾对上，中间按比例', $ => {
  $(`put('${LRC}'); mapTimes(t => 4 + (t - 3) * 1.2); build()`);
  same($('times()'), [4, 10, 16, 22]);
});
test('时间按人声对准过的，换成文件里没写逐字的新时间，仍算对准过；换了字的不算', $ => {
  $(`put('${LRC}'); S.lines.forEach(x => (x.heard = true))`);
  $(`again('${LRC}'.replace('00:08.00', '00:08.50'))`);
  same($('S.lines[1].heard'), true);
});
test('整首歌拉匀时，每个成片版本的片段也跟着挪', $ => {
  $(
    `put('${LRC}'); S.clip = { a: 3, b: 13 }; S.outs = [{ ratio: 'h', safe: '', clip: null }, { ratio: 'v', safe: '', clip: { a: 8, b: 18 } }]; mapTimes(t => t + 2)`
  );
  same($('[S.clip, S.outs[0].clip, S.outs[1].clip]'), [{ a: 5, b: 15 }, null, { a: 10, b: 20 }]);
});
test('导出前能查出：没时间、没听清、排在歌外面、切断', $ => {
  $(`put('${LRC}\\n[01:10.00]多出来的一句'); S.lines[0].t = null; S.lines[1].weak = true; build()`);
  same($('checkUp().map(x => x.k)'), ['none', 'weak', 'out']);
  same($('checkUp().map(x => x.I)'), [[0], [1], [4]]);
  same($('checkUp({ a: 13.5, b: 30 }).some(x => x.k === "cut")'), true);
});
test('说过没问题的不再提；又改得更短、换了画幅或平台，重新提', $ => {
  $(`put('[00:03.00]你好\\n[00:08.00]everybody remembers melodies\\n[00:20.00]再见')`);
  const fast = len =>
    $(
      `(() => { const x = S.lines[1]; x.wt = x.wt.map((_, k) => x.t + k * 0.01); x.e = x.t + ${len}; build(); return checkUp().some(c => c.k === 'fast'); })()`
    );
  same(fast(0.5), true);
  $(`S.lines[1].seen = seenAs(show[1], 'fast') + ',' + seenAs(show[1], 'safe')`);
  same([fast(0.5), fast(0.4)], [false, true]);
  same($(`[passed(1, 'safe'), passed(1, 'wide'), (S.ratio = 'v', passed(1, 'safe'))]`), [true, false, false]);
  /* 早先的项目只写了哪种问题 */
  $(`S.lines[1].seen = 'fast'`);
  same(fast(0.4), false);
});
test('按 I、O 只改一头：另一头和别的词不动', $ => {
  $(`put('${LRC}')`);
  const a = $('show[1].W.map(w => w.t)'),
    e = $('show[1].end');
  $(`startTo(shot(1), 7.6); build()`);
  same($('[show[1].t, show[1].end]'), [7.6, e]);
  same($('show[1].W.slice(1).map(w => w.t)'), a.slice(1));
  $(`endTo(shot(1), show[1].end - 0.5); build()`);
  same($('show[1].t'), 7.6);
});
test('网上找的歌词：长短对得上才用里面的时间，纯音乐和重复的不要', $ => {
  const L = '[00:01.00]甲\\n[00:05.00]乙';
  same(
    $(`rankLyrics([
      { trackName: '远', duration: 200, syncedLyrics: '${L}' },
      { trackName: '近', duration: 181, syncedLyrics: '${L}' },
      { trackName: '近', duration: 181, syncedLyrics: '${L}' },
      { trackName: '无', duration: 180, instrumental: true, plainLyrics: 'x' },
      { trackName: 1, duration: '3', plainLyrics: '丙' }, null
    ], 180).map(x => [x.n, x.fits, x.text.split('\\n').length, x.text[0]])`),
    [
      ['近', true, 2, '['],
      ['远', false, 2, '甲'],
      ['', false, 1, '丙']
    ]
  );
  same($('rankLyrics({ error: 1 }, 180)'), []);
});
test('只做一段：带时间的按时间挑、从头算起；没时间的按选的句子；本来就是这一段的不再挑', $ => {
  same(
    $(`partLines(parse('${LRC}'), { a: 7, b: 14 }).map(x => [x.text, x.t])`),
    $(`parse('${LRC}').slice(1, 3).map(x => [x.text, x.t - 7])`)
  );
  same($(`partLines(parse('甲\\n乙\\n丙\\n丁'), { a: 30, b: 60 }, 1, 2).map(x => x.text)`), ['乙', '丙']);
  same($(`partLines(parse('${LRC}'), { a: 40, b: 80 }).length`), 4);
  same($(`partLines(parse('${LRC}'), null).length`), 4);
});
test('读歌曲文件里的封面：有好几张时用正面的', $ => {
  const B = s => [...s].map(c => c.charCodeAt(0)),
    u32 = n => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255],
    pic = (k, v) => [0, ...B('image/png'), 0, k, 0, ...Array(200).fill(v)],
    tag = d => [...B('APIC'), ...u32(d.length), 0, 0, ...d],
    body = [...tag(pic(0, 7)), ...tag(pic(3, 9))],
    n = body.length;
  const A = [...B('ID3'), 3, 0, 0, (n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127, ...body],
    r = $(`(() => { const p = tags(new Uint8Array(${JSON.stringify(A)}).buffer).pic; return [p.length, p[0], p[199]]; })()`);
  same(r, [200, 9, 9]);
  const F = [0, 0, 0, 3, ...u32(9), ...B('image/png'), ...u32(0), ...Array(16).fill(0), ...u32(150), ...Array(150).fill(5)],
    f = [...B('fLaC'), 134, 0, 0, F.length, ...F];
  same($(`(() => { const p = tags(new Uint8Array(${JSON.stringify(f)}).buffer).pic; return [p.length, p[0]]; })()`), [150, 5]);
});
test('网易云的 YRC：逐字时间、英文带空格的词、作词作曲那几行', $ => {
  const T = `{"t":0,"c":[{"tx":"作词: "},{"tx":"某人"}]}
[1000,2000](1000,300,0)清(1300,300,0)晨(1600,400,0)的(2000,500,0)风
[4000,1500](4000,400,0)hello (4400,300,0)my (4700,800,0)friend
[20000,900](20000,900,0)啊`;
  $(`put(asLrc(${JSON.stringify(T)}))`);
  same($('S.lines.map(x => x.text)'), ['清晨的风', 'hello my friend', '啊']);
  same($('S.lines[0].wt'), [1, 1.3, 1.6, 2]);
  same($('S.lines[1].wt'), [4, 4.4, 4.7]);
  same($('S.lines.map(x => x.sec)'), [0, 0, 1]);
});
test('Apple Music 的 TTML：一个词拆成几截、译文、和声不要、按段分开', $ => {
  const T = `<tt xmlns="http://www.w3.org/ns/ttml"><head><metadata><translations><translation xml:lang="zh"><text for="L2">我们&amp;你</text></translation></translations></metadata></head><body>
<div begin="1.0" end="5"><p begin="1.000" end="3.2" itunes:key="L1"><span begin="1.000" end="1.4">Beau</span><span begin="1.4" end="1.8">ti</span><span begin="1.8" end="2.0">ful</span> <span begin="2.1" end="3.2">day</span><span ttm:role="x-bg"><span begin="2.5" end="3">(ooh)</span></span><span ttm:role="x-translation" xml:lang="zh">美好的一天</span></p></div>
<div><p begin="0:04.500" end="0:06" itunes:key="L2"><span begin="4.5" end="5">we&apos;re</span> <span begin="5" end="6">here</span></p>
<p begin="1:08.0" end="1:09"><span begin="1:08.0" end="1:08.5">晚</span>
  <span begin="1:08.5" end="1:09">安</span></p></div></body></tt>`;
  $(`put(asLrc(${JSON.stringify(T)}))`);
  same($('S.lines.map(x => [x.text, x.tr])'), [
    ['Beautiful day', '美好的一天'],
    ["we're here", '我们&你'],
    ['晚安', '']
  ]);
  same($('S.lines.map(x => x.wt)'), [
    [1, 2.1],
    [4.5, 5],
    [68, 68.5]
  ]);
  same($('S.lines[1].sec > S.lines[0].sec'), true);
  same($(`asLrc('${LRC}') === '${LRC}'`), true);
});
test('一次挪好几句：保持间隔，碰到没选中的句子就停', $ => {
  $(`put('${LRC}')`);
  same($('[groupTo(groupShot([1, 2]), 1), times()][1]'), [3, 9, 14, 18]);
  $('build(); groupTo(groupShot([1, 2]), 99); build()');
  same($('S.lines[2].t < S.lines[3].t && Math.abs(S.lines[2].t - S.lines[1].t - 5) < 1e-6'), true);
});
test('只把一段里的几句标成副歌：单独分出一段，别的句子不动', $ => {
  $(`put('${LRC}')`);
  $('S.lines.forEach(x => ((x.sec = 0), (x.pick = 3))); choLines([1, 2], true)');
  same($('S.lines.map(x => [x.sec, !!x.cho, x.pick ?? null])'), [
    [0, false, 3],
    [1, true, null],
    [1, true, null],
    [2, false, 3]
  ]);
  $('choLines([1, 2], false)');
  same($('S.lines.map(x => [x.sec, !!x.cho])'), [
    [0, false],
    [1, false],
    [1, false],
    [2, false]
  ]);
});
test('标记不当成歌词：主歌副歌、Verse、间奏，放在括号里或带冒号都认；同一行写着歌词的只去掉标记', $ => {
  const f = t => $(`parse(${JSON.stringify(t)}).map(x => [x.text, x.sec, x.cho ?? null])`);
  same(
    f(
      '晚风\n作词：张三\n\n主歌：\n风吹过操场\n坐在看台上\n副歌：\n你说明天会晴朗\n(会晴朗)\n[Guitar Solo]\n\n第二段主歌：\n雨落在窗台\n\n你说明天会晴朗'
    ),
    [
      ['风吹过操场', 1, false],
      ['坐在看台上', 1, false],
      ['你说明天会晴朗', 2, true],
      ['(会晴朗)', 2, true],
      ['雨落在窗台', 3, false],
      ['你说明天会晴朗', 4, true]
    ]
  );
  same(
    f(
      '[Verse 1]\nWalking home\n\n[Pre-Chorus]\nAlmost there\n\n[Chorus x2]\nHold me closer\n(Hold me closer)\n(Instrumental)\n(x2)\nOutro\nMusic'
    ),
    [
      ['Walking home', 0, false],
      ['Almost there', 1, false],
      ['Hold me closer', 2, true],
      ['(Hold me closer)', 2, true],
      ['Music', 3, false]
    ]
  );
  same(
    f('副歌：你说明天\n主歌A: 我在这里').map(x => x[0]),
    ['你说明天', '我在这里']
  );
  /* 没标副歌的，还是交给它自己认 */
  same(
    f('[Verse 1]\n甲\n[Verse 2]\n乙').map(x => x[2]),
    [null, null]
  );
});
test('LRC 里带时间的标记：不占时间，也不会变成译文', $ => {
  same(
    $(
      `parse('[ar:某人]\\n[00:01.00][Verse]\\n[00:01.00]清晨的风\\n[00:05.00]副歌：\\n[00:05.00]Baby come with me\\n[00:09.00](come with me)').map(x => [x.text, x.tr, x.t, x.sec, !!x.cho])`
    ),
    [
      ['清晨的风', '', 1, 0, false],
      ['Baby come with me', '', 5, 1, true],
      ['(come with me)', '', 9, 1, true]
    ]
  );
});
/* 造一份“模型听到的结果”：每格 0.04 秒，hits 里写第几格最像哪几个词元、各有多像 */
const heardAs = (tokens, blk, T, hits) =>
  `(() => { const V = ${tokens.length}, lp = new Uint8Array(${T} * V).fill(200);
    for (let t = 0; t < ${T}; t++) lp[t * V + ${blk}] = 0;
    for (const [t, m] of ${JSON.stringify(hits)}) { lp[t * V + ${blk}] = 60; for (const k in m) lp[t * V + +k] = Math.round(-8 * Math.log(m[k])); }
    return { lp, T: ${T}, V, blk: ${blk} }; })()`;
/* 中文词表的写法：一个字 3 个字节，每个字节换成一个字符，前面加 ▁ */
const bbpe = c => {
  const U = [
    [256, 32],
    [32, 95],
    [288, 18],
    [308, 11],
    [321, 8],
    [330, 53],
    [384, 39]
  ].flatMap(([a, n]) => Array.from({ length: n }, (_, i) => a + i));
  return [...new TextEncoder().encode(c)].map(b => String.fromCharCode(U[b])).join('');
};
test('听写中文：整个的字、几块拼起来的字都写得出来；拼到一半没下文的不要；没把握的给备选', $ => {
  const Q = bbpe('窗'),
    tokens = ['<blk>', '▁' + bbpe('我'), '▁' + bbpe('你'), '▁' + Q[0], Q[1], Q[2], '▁' + bbpe('握')],
    hits = [
      [10, { 1: 0.95 }],
      [20, { 2: 0.3, 1: 0.2 }],
      [30, { 3: 0.9 }],
      [31, { 4: 0.9 }],
      [32, { 5: 0.8 }],
      [60, { 3: 0.9 }]
    ];
  same(
    $(`scribe({ ...${heardAs(tokens, 0, 80, hits)}, zh: { tokens: ${JSON.stringify(tokens)}, same: '你拟泥 我' }, en: null })`).map(w => [
      w.w,
      +w.t.toFixed(2),
      w.p > 0.4,
      w.alt
    ]),
    [
      ['我', 0.4, true, ''],
      ['你', 0.8, false, '我拟泥'],
      ['窗', 1.2, true, '']
    ]
  );
});
test('听写英文：几截拼成一个词，I 大写，句首大写', $ => {
  const tokens = ['▁i', '▁walk', 'ing', '▁home', '<b>'];
  $(
    `var W = scribe({ ...${heardAs(tokens, 4, 60, [
      [5, { 0: 0.9 }],
      [10, { 1: 0.9 }],
      [14, { 2: 0.3 }],
      [20, { 3: 0.9 }]
    ])}, zh: null, en: { tokens: ${JSON.stringify(tokens)}, at: 0 } })`
  );
  same($('W.map(w => w.w)'), ['I', 'walking', 'home']);
  same($('[draftLine(W.slice(1)).text, draftLine(W).low]'), ['Walking home', { 1: '' }]);
});
test('草稿断句：在停得久的地方断，不拆开一个词，前奏里零星的字去掉', $ => {
  $(`var at = 0, W = [{ w: '啊', t: 0, p: 0.2 }], say_ = (s, a) => [...s].forEach((c, i) => W.push({ w: c, t: a + i * 0.4, p: 0.9 }));
     say_('清晨的风吹过山岗', 10); say_('我把心事写在信纸上', 14.6); say_('远方的你是否也一样', 19.6)`);
  same($(`cutLines(W).map(L => L.map(w => w.w).join(''))`), ['清晨的风吹过山岗', '我把心事写在信纸上', '远方的你是否也一样']);
  same($('cutLines([]).length'), 0);
});
test('校对听写：改过的字不再标成没把握，别的还标着；拆开、合并跟着走', $ => {
  $(
    `S.lines = [{ text: '青台如金', tr: '', t: 1, wt: [1, 1.4, 1.8, 2.2], sec: 0, low: { 1: '苔', 3: '今' } }]; S.draft = true; settle(false); setSel(0)`
  );
  $(`setText('青苔如金'); thaw()`);
  same($('S.lines[0].low'), { 3: '今' });
  $('splitLine(2)');
  same($('S.lines.map(x => [x.text, x.low])'), [
    ['青苔', {}],
    ['如金', { 1: '今' }]
  ]);
  $('joinLine()');
  same($('[S.lines.length, S.lines[0].low]'), [1, { 3: '今' }]);
});
test('听写时副歌几遍各错各的，找得出是同一句；不相干的、太短的不算', $ => {
  $(
    `S.lines = ['你说明天会很晴朗', '你说名天会很晴朗', '你说明天会情朗', '把这首歌唱到天亮', '你说明天会很晴朗', '你说'].map((text, i) => ({ text, tr: '', t: i * 5 + 1, sec: 0 }))`
  );
  same($('[nearLines(0), nearLines(3), nearLines(5)]'), [[1, 2], [], []]);
});
test('几个版本各有各的样子：换来换去互不影响，中间改了歌词也对得上，改回共用就和大家一样', $ => {
  $(`${source('picture/templates')}
    ${source('flow/wear')}`);
  $(
    `put('${LRC}'); S.outs = [{ ratio: 'h', safe: '', clip: null }, { ratio: 'v', safe: '', clip: { a: 8, b: 18 } }]; S.tpl = 'roll'; S.mode = 'roll'`
  );
  $(`turnOut(1); ownLook(); S.tpl = 'neon'; S.mode = ''; S.lines.forEach((x, i) => (x.style = i))`);
  same($('(turnOut(0), [S.tpl, S.mode, S.ratio, S.lines[1].style ?? null, S.base])'), ['roll', 'roll', 'h', null, null]);
  $(`S.lines.splice(1, 1); S.theme = 'x'; build()`);
  same($('(turnOut(1), [S.tpl, S.mode, S.ratio, S.lines.map(x => x.style)])'), ['neon', '', 'v', [0, 2, 3]]);
  same($('(shareLook(), [S.tpl, S.theme, S.lines[0].style ?? null, S.outs.map(o => !!o.look)])'), ['roll', 'x', null, [false, false]]);
});
/* 下面三条查页面和代码对不对得上。改界面时删了按钮、写错消息名，浏览器里往往不报错，只是点了没反应 */
const walk = d =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? walk(path.join(d, f.name)) : [path.join(d, f.name)])),
  CODE = walk(path.join(root, 'js')).map(f => [path.basename(f), fs.readFileSync(f, 'utf8')]),
  HTML = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
/* 听到的一串字，每个 { w, t, p }。at 是从第几秒起，隔 0.4 秒一个 */
const heardAt = (s, at, p = 0.9) => [...s].map((w, k) => ({ w, t: at + k * 0.4, p, alt: '' }));
const lyricAt = (text, at) => ({ text, tr: '', sec: 0, t: at, wt: [...text].map((_, k) => at + k * 0.4), heard: true });
test('LRC 双语歌词：译文跟在同一行；没有译文的句子后面不留空格', $ => {
  $('t => put(t)')('[00:01.00]Hello there | 你好\n[00:05.00]没有译文的一句');
  same($("SUBS.lrc2.make(subLines(null))"), '[00:01.00]Hello there 你好\n[00:05.00]没有译文的一句');
});
test('听写的草稿：没把握的字标出来；和前后凑不成词的字，把握一般也标', $ => {
  const low = $('(s, P) => Object.keys(draftLine([...s].map((w, k) => ({ w, t: k, p: P[k] ?? 0.9, alt: "" }))).low).map(Number)');
  same(low('我们坐在看台', { 4: 0.6, 5: 0.6 }), []);
  same(low('我们坐在看台', { 4: 0.3 }), [4]);
  same(low('我们抹在看台', { 2: 0.6 }), [2]);
});
test('歌词核对：漏贴的副歌找得到，用贴过的那几句补上，译文和副歌都带上', $ => {
  const put = $(`(L, W) => { S.lines = L; build(); compareSung(W); return missNow().map(m => [m.L.map(x => x.text), m.L.map(x => x.old)]); }`),
    A = [lyricAt('你说明天会晴朗', 2), lyricAt('把这首歌唱到天亮', 6), lyricAt('火车开往远方城市', 12)];
  A[0].tr = 'sunny';
  A[0].cho = A[1].cho = true;
  A[2].sec = 1;
  const W = [...heardAt('你说明天会晴朗', 2), ...heardAt('把这首歌唱到天亮', 6), ...heardAt('火车开往远方城市', 12), ...heardAt('你说明天会晴狼', 20), ...heardAt('把这首歌唱到天', 24)];
  same(put(A, W), [[['你说明天会晴朗', '把这首歌唱到天亮'], [0, 1]]]);
  $(`(() => { const m = missNow()[0]; globalThis.redo = [...fillMiss(m, m.L.map(x => x.text).join('\\n'))]; build(); })()`);
  same($('S.lines.map(x => x.text)'), ['你说明天会晴朗', '把这首歌唱到天亮', '火车开往远方城市', '你说明天会晴朗', '把这首歌唱到天亮']);
  same($('[S.lines[3].tr, S.lines[3].wrote ?? null, redo, missNow().length]'), ['sunny', null, [3, 4], 0]);
});
test('歌词核对：贴全了的不提；只多几个字的和声不提；人说过不是歌词的，重新对时间也不再提', $ => {
  const run = $(`(L, W) => { S.lines = L; build(); compareSung(W); return missNow().length; }`),
    A = () => [lyricAt('你说明天会晴朗', 2), lyricAt('把这首歌唱到天亮', 6)],
    all = [...heardAt('你说明天会晴朗', 2), ...heardAt('把这首歌唱到天亮', 6)];
  same(run(A(), all), 0);
  same(run(A(), [...all, ...heardAt('啊啊啊', 14)]), 0);
  const more = [...all, ...heardAt('窗外下着小雨我还记得', 14)];
  same(run(A(), more), 1);
  $('missNow()[0].no = 1');
  same(run(A(), more), 0);
});
test('歌词核对：没贴过的是听写的，补上以后要核对，改了字或者看过就不再提；人改过再补也行', $ => {
  $(`((L, W) => { S.lines = L; build(); compareSung(W); fillMiss(missNow()[0], '窗外下着小雨\\n我还记得你'); build(); })`)(
    [lyricAt('你说明天会晴朗', 2)],
    [...heardAt('你说明天会晴朗', 2), ...heardAt('窗外下着小雨', 14)]
  );
  same($('S.lines.map(x => [x.text, x.wrote ?? 0])'), [
    ['你说明天会晴朗', 0],
    ['窗外下着小雨', 1],
    ['我还记得你', 1]
  ]);
  same($("checkUp().filter(c => c.k === 'wrote').map(c => c.n)"), [1]);
  $("setSel(1); setText('窗外下着大雨')");
  same($("checkUp().filter(c => c.k === 'wrote').length"), 0);
});
test('歌词核对：没听清的句子说得出唱的是什么；对得上的、听得含糊的不说；挪整首的时间时跟着挪', $ => {
  const run = $(`(L, W) => { S.lines = L; build(); compareSung(W); return S.lines[0].hear ?? null; }`),
    x = () => ({ ...lyricAt('把这首歌唱到天亮', 6), weak: true });
  same(run([x()], heardAt('窗外下着小雨', 6)), '窗外下着小雨');
  same(run([x()], heardAt('把这首歌唱到', 6)), null);
  same(run([x()], heardAt('窗外下着小雨', 6, 0.3)), null);
  run([lyricAt('你说明天会晴朗', 2)], [...heardAt('你说明天会晴朗', 2), ...heardAt('窗外下着小雨', 14)]);
  same($('(mapTimes(t => t + 3), missNow().map(m => [+m.a.toFixed(1), +m.L[0].t.toFixed(1)]))'), [[16.8, 17]]);
});
test('代码里用到的每个按钮、输入框，页面上都有，而且没有重名', () => {
  const ids = [...HTML.matchAll(/ id="([^"]+)"/g)].map(m => m[1]),
    twice = ids.filter((x, i) => ids.indexOf(x) !== i),
    lost = CODE.flatMap(([f, t]) => [...t.matchAll(/\$\('([\w-]+)'\)/g)].filter(m => !ids.includes(m[1])).map(m => `${f}：${m[1]}`));
  same([twice, lost], [[], []]);
});
test('发出去的消息都有人听，听的消息都有人发', () => {
  const pick = re => new Set(CODE.flatMap(([, t]) => [...t.matchAll(re)].flatMap(m => m[1].split(' ')))),
    sent = pick(/\bemit\('([^']+)'/g),
    heard = pick(/\bbus\.on\('([^']+)'/g);
  same([[...sent].filter(x => !heard.has(x)), [...heard].filter(x => !sent.has(x))], [[], []]);
});
test('所有页面脚本可共存于一个全局作用域', () => {
  const files = [...HTML.matchAll(/<script src="(js\/[^"]+)"/g)].map(m => m[1]);
  if (!files.length) throw Error('没有找到脚本');
  new vm.Script(files.map(f => fs.readFileSync(path.join(root,f),'utf8')).join('\n;\n'));
});
test('没有闲着的东西：每个文件都用上了，起了名字的函数、按钮、图片都有人用', () => {
  const all = CODE.map(([, t]) => t).join('\n'),
    css = fs
      .readdirSync(path.join(root, 'css'))
      .map(f => fs.readFileSync(path.join(root, 'css', f), 'utf8'))
      .join('\n'),
    files = walk(path.join(root, 'js')).map(f => path.relative(root, f).split(path.sep).join('/')),
    names = [...all.matchAll(/^(?:async )?(?:function|const|let) (\w+)/gm)].map(m => m[1]),
    ids = [...HTML.matchAll(/ id="([^"]+)"/g)].map(m => m[1]),
    count = (t, w) => t.split(new RegExp(`(?<![\\w$-])${w}(?![\\w-])`)).length - 1,
    pics = fs.readdirSync(path.join(root, 'img')),
    tpl = [...fs.readFileSync(path.join(root, 'js/picture/templates.js'), 'utf8').matchAll(/^    id: '(\w+)'/gm)].map(m => m[1]);
  same(
    [
      files.filter(f => !HTML.includes(`src="${f}"`)),
      names.filter(w => count(all, w) < 2),
      ids.filter(i => !i.startsWith('v-') && !count(all, i) && !css.includes('#' + i) && count(HTML, i) < 2),
      pics.filter(f => !HTML.includes('img/' + f) && !tpl.includes(f.replace('.webp', '')))
    ],
    [[], [], [], []]
  );
});
console.log(bad ? `\n${n} 条里有 ${bad} 条没过` : `\n${n} 条全部通过`);
process.exit(bad ? 1 : 0);
