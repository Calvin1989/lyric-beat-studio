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
    `var window = globalThis, dur = 60, buf = {}, peaks = [], pos = 0, commit = () => {}, now = () => pos;
     ${FILES.map(source).join('\n')}
     /* 和 flow/song.js 放歌词时一样：先读，再和原来的对照 */
     function put(t) { S.text = t; S.lines = parse(t); settle(); }
     function again(t, how = S.zhAs) {
       const L = parse(t, how), own = S.text, M = mergeLines(S.lines, L, true, parse(own, how));
       S.lines = M.lines; S.text = t; settle(); return M;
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
test('存成逐字 LRC、TTML 再读回来，字和时间都一样', $ => {
  $(`put('[00:03.00]你说&明天会晴朗 | 第一句译文\\n[00:08.00]We sing it loud tonight\\n\\n[00:20.00]再见'); S.lines[1].who = 1; build()`);
  const W = $('S.lines.map(x => x.wt.map(t => +t.toFixed(2)))'),
    T = $('S.lines.map(x => x.text)');
  for (const [k, tr] of [
    ['ttml', '第一句译文'],
    ['wlrc', '第一句译文']
  ]) {
    const L = $(`parse(asLrc(SUBS.${k}.make(subLines(null))))`);
    same([L.map(x => x.text), L.map(x => x.wt.map(t => +t.toFixed(2))), L[0].tr], [T, W, tr]);
  }
});
test('逐字字幕里最后一个词：定过结尾的唱到结尾，没定过的最多 0.9 秒', $ => {
  const last = () => $(`(L => +(wordEnd(L, L.W.length - 1) - lastOf(L.W).t).toFixed(2))(subLines(null)[0])`);
  $(`put('[00:03.00]你好\\n[00:20.00]再见')`);
  same(last(), 0.9);
  $('S.lines[0].e = lastOf(S.lines[0].wt) + 2; build()');
  same(last(), 2);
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
test('剪贴拼贴：唱到什么配什么照片，没有照片的不配', $ => {
  $(`var addScript = () => {}, SKIES = {};
    ${fs.readFileSync(path.join(root, 'lib/cutouts.js'), 'utf8')}
    ${source('picture/pool')}
    ${source('picture/cutouts')}`);
  const ids = t => $(`thingsIn(${JSON.stringify(t)}, '', toks(${JSON.stringify(t)})).map(q => q.id)`);
  same(
    ['一只狐狸跑过雪地', '猫和狗在吵架', '老虎不发威', '马上就来', 'the lion sleeps tonight', '我相信你'].map(ids),
    [['fox'], ['cat', 'dog'], ['tiger'], [], ['lion'], []]
  );
  /* 中文整个词都算，才能把“狮子”两个字一起换颜色 */
  same($(`thingsIn('一只狮子', '', toks('一只狮子')).map(q => [q.wi, q.n])`), [[2, 2]]);
  same($(`[pickOf('c:cat:1'), pickOf('c:nothing'), pickOf('cat')]`), [{ id: 'cat', n: 1, wi: -1 }, null, null]);
});
test('照片素材：清单、文件、词表、来源对得上', $ => {
  const T = f => fs.readFileSync(path.join(root, f), 'utf8'),
    list = vm.runInNewContext(T('lib/cutouts.js') + ';CUTOUTS'),
    table = T('js/picture/cutouts.js'),
    from = T('lib/cutouts/SOURCES.md'),
    words = [...table.matchAll(/^  \['(\w+)', '[^']+', '[ao]?', \/.*\/, '([^']+)'\]/gm)].map(m => [m[1], m[2].split(' ')]),
    all = words.flatMap(w => w[1]),
    bad = [];
  for (const id of Object.keys(list)) {
    const w = { CUT_IN: {} };
    vm.runInNewContext(T(`lib/cutouts/${id}.js`), { window: w });
    if (w.CUT_IN[id].length !== list[id].length) bad.push(id + ' 张数');
    if (!words.some(q => q[0] === id)) bad.push(id + ' 没有词');
    if (from.split(`| ${id} |`).length - 1 !== list[id].length) bad.push(id + ' 来源');
  }
  same([bad, all.filter((w, i) => all.indexOf(w) !== i)], [[], []]);
});
test('词表：天气都有写法，同一个词不写两遍，借用的照片都写在词表里', $ => {
  const T = f => fs.readFileSync(path.join(root, f), 'utf8'),
    sky = [...T('js/picture/weather.js').matchAll(/^  (\w+): \{/gm)].map(m => m[1]),
    W = $('WORDS.map(w => [w[0], w[1], w[3]])'),
    all = W.flatMap(w => w[2].split(' ')),
    table = T('js/picture/cutouts.js'),
    by = [...table.split('const BY_WORD = {')[1].split('};')[0].matchAll(/^  (\w+): '/gm)].map(m => m[1]);
  same(
    [W.filter(w => w[1] && !sky.includes(w[1])).map(w => w[0]), all.filter((w, i) => all.indexOf(w) !== i), by.filter(k => !W.some(w => w[0] === k))],
    [[], [], []]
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
test('说过没问题的不再提；又改得更短，重新提', $ => {
  $(`put('[00:03.00]你好\\n[00:08.00]everybody remembers melodies\\n[00:20.00]再见')`);
  const fast = len =>
    $(
      `(() => { const x = S.lines[1]; x.wt = x.wt.map((_, k) => x.t + k * 0.01); x.e = x.t + ${len}; build(); return checkUp().some(c => c.k === 'fast'); })()`
    );
  same(fast(0.5), true);
  $(`S.lines[1].seen = seenAs(show[1], 'fast')`);
  same([fast(0.5), fast(0.4)], [false, true]);
  same($(`passed(1, 'weak')`), false);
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
test('后台对准每个字：只写进没动过的句子；没听清、差太远的不用；同样的两句各归各', $ => {
  $(source('ui/tune').match(/const newTimes[\s\S]*?\n(?=function tuneApply)/)[0]);
  const A = ['甲乙', '丙丁', '甲乙', '戊己', '庚辛', '壬癸'].map((text, i) => ({ text, t: i * 5 + 1 })),
    C = A.map((a, i) => ({ text: a.text, t: a.t + (i === 3 ? 3 : 0.2), wt: [a.t + 0.2, a.t + 0.9], weak: i === 1 }));
  const r = $(`((A, C) => {
    const N = newTimes(A, C), L = A.map(a => ({ ...a }));
    L[4].t += 0.5; L[5].text = '改过'; L.splice(1, 0, { text: '新加的', t: 3 });
    return [tuneInto(L, N), L.map(x => [x.t, x.wt?.[1], !!x.heard])];
  })(${JSON.stringify(A)}, ${JSON.stringify(C)})`);
  same(r, [2, [[1.2, 1.9, true], [3, undefined, false], [6, undefined, false], [11.2, 11.9, true], [16, undefined, false], [21.5, undefined, false], [26, undefined, false]]]);
});
test('从文件名认出歌名歌手：去掉序号、音质、网站名；找到的是不是这一首', $ => {
  const N = f => $(`(o => [o.ttl, o.sub])(songName(${JSON.stringify(f)}))`);
  same(
    ['周杰伦 - 晴天.mp3', '01. 周杰伦 - 七里香 (Live)_320k.flac', '03 晴天.mp3', '陈奕迅-富士山下 [mqms2].mp3', 'Ed Sheeran - Shape of You (Official Video).mp4', '7 rings.mp3', 'Ka-Ching.mp3', '1989.mp3'].map(N),
    [['晴天', '周杰伦'], ['七里香 (Live)', '周杰伦'], ['晴天', ''], ['富士山下', '陈奕迅'], ['Shape of You', 'Ed Sheeran'], ['7 rings', ''], ['Ka-Ching', ''], ['1989', '']]
  );
  same(['录音 3', 'Recording_12', '新录音(2)', '晴天', 'mmexport1690', '2024'].map(t => $(`noName(${JSON.stringify(t)})`)), [true, true, true, false, true, true]);
  const Y = (x, a, b) => $(`sameSong(${JSON.stringify({ off: 1, ...x })}, '${a}', '${b}')`);
  same(
    [Y({ n: '周杰伦-晴天', by: '周杰伦' }, '晴天', '周杰伦'), Y({ n: '晴天', by: '周杰伦' }, '周杰伦', '晴天'), Y({ n: '晴天', by: '别人', off: 2.5 }, '晴天', '周杰伦'), Y({ n: '晴天', by: '周杰伦', off: 9 }, '晴天', '周杰伦'), Y({ n: '雨天', by: '孙燕姿' }, '晴天', '')],
    [true, true, false, false, false]
  );
  same($(`[{ n: '005_赵雷 - 成都', by: '赵雷' }, { n: '成都-赵雷', by: '赵雷' }, { n: '晴天', by: '' }, { n: 'Ed Sheeran - Shape of You', by: 'Ed Sheeran' }, { n: 'Beyond', by: 'Beyond' }].map(bareName)`), ['成都', '成都', '晴天', 'Shape of You', 'Beyond']);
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
  $('S.lines.forEach(x => (x.sec = 0)); choLines([1, 2], true)');
  same($('S.lines.map(x => [x.sec, !!x.cho])'), [
    [0, false],
    [1, true],
    [1, true],
    [2, false]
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
    `S.lines = [{ text: '青台如金', tr: '', t: 1, wt: [1, 1.4, 1.8, 2.2], sec: 0, low: { 1: '苔', 3: '今' } }]; S.draft = true; settle(); setSel(0)`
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
/* 排画面要用到的文件，画布不用 */
const lib = f => fs.readFileSync(path.join(root, 'lib', f + '.js'), 'utf8'),
  scene = ($, L, style = 'travel') =>
    $(`var addScript = () => {}, MEDIA = {}, pen = { peek: true }, FONTS = [1, 2, 3, 4, 5], SIZES = { h: 1, v: 1, p: 1, s: 1 }, modeNow = () => S.mode;
      ${lib('cutouts')}
      ${lib('places')}
      ${['pool', 'color', 'skins', 'cutouts', 'places', 'land', 'styles', 'feel', 'cast', 'world', 'weather', 'walls', 'doodle', 'signs', 'play', 'hero', 'wipe'].map(f => source('picture/' + f)).join('\n')}
      ${['look', 'outs', 'clean'].map(f => source('flow/' + f)).join('\n')}
      var draw = (L, style) => { S.lines = L.map((text, i) => ({ text, tr: '', t: 6 + i * 3, sec: Math.floor(i / 6) })); putOn(S, style); build(); };
      draw(${JSON.stringify(L)}, ${JSON.stringify(style)})`);
const SONG = ['我坐在海边等你', '海风吹过灯塔', '狮子躺在草原上', '火车开往远方', '下雪了', '好想再见你一次', '我坐在海边等你', '海风吹过灯塔'];
test('对准：一句里有几个字被甩到老远，收回到它旁边；好好的不动', $ => {
  const go = (w, lo = 0) => $(`(() => { const w = ${JSON.stringify(w)}, n = gather(w, ${lo}); return [n, w.map(t => +t.toFixed(2))]; })()`);
  same(go([1, 1.4, 1.8, 2.2, 30, 31]), [2, [1, 1.4, 1.8, 2.2, 2.6, 3]]);
  same(go([2, 20, 20.3, 20.6], 19.9), [1, [19.9, 20, 20.3, 20.6]]);
  same(go([1, 5, 6]), [0, [1, 5, 6]]);
});
test('没唱到东西的句子：按心情找得到图，中文没有整词就按字找；真没有才空着', $ => {
  scene($, SONG);
  const has = (l, id) => same($(`feelIn(${JSON.stringify(l)})`).includes(id), true);
  has('苦辣酸甜', 'lemon');
  has('永不磨灭', 'hourglass');
  has('此心永系君身旁', 'teddy');
  has('珠泪滚滚落红尘', 'eye');
  same($(`feelIn('一人一力')`), []);
});
test('长卷：唱到的东西在画里；同样的歌词再唱一遍，还是同一个地方、同一张照片；一站接一站，中间不空', $ => {
  scene($, SONG);
  $('S.vary = false; build()');
  const at = $(`S.lines.map((_, i) => { const s = world.st.find(q => q.L === show[i]); return [s.sc.pl, s.pics[0]?.id]; })`);
  same([at[0][0], at[1][1], at[2][1], at[3][1], at[4][0]], ['beach', 'lighthouse', 'lion', 'train', 'snow']);
  same(at.slice(6), at.slice(0, 2));
  same($('world.st.every((s, i, A) => !i || s.kind === "end" || (s.x > A[i - 1].x && s.x - A[i - 1].x < 1.3))'), true);
  same($('world.st.map(s => s.kind).filter(k => k !== "line")'), ['title', 'rest', 'rest', 'end']);
  same($('world.sc.every((c, i, A) => !i || c.x0 > A[i - 1].xb - 1e-9 && c.x0 < c.xa)'), true);
});
test('陪衬的东西要合眼前的地方：教室里不冒出海豚；去看海就到海边', $ => {
  const L = ['教室的窗户', '我想去看海', '妈妈的厨房', '山的那一边', '灯塔照亮海面', '沙漠里的一棵树', '操场上的夕阳'];
  scene($, L, 'sea');
  for (const id of ['sea', 'travel', 'city', 'home']) {
    $(`draw(${JSON.stringify(L)}, '${id}')`);
    const R = $(`world.st.filter(s => s.kind === 'line').map(s => [s.sc.pl, s.pics.map(p => [p.id, p.wi, ids(PLACES[s.sc.pl].mid).includes(p.id)])])`);
    /* 头一样可以是心情联想到的；后面请来作陪的，一定是这个地方常有的 */
    same(R.flatMap(([, P]) => P.slice(1).filter(p => p[1] < 0 && !p[2])), []);
    same([['sea', 'beach', 'palms', 'bridge'].includes(R[1][0]), R[1][1][0][1] >= 0, R[2][0], R[6][1].some(p => p[0] === 'sailboat')], [true, true, 'room', false]);
  }
});
test('大画：一句一格，再唱到同一句就回到老地方；没人唱时往隔壁走，不退成整张；片尾只露最后几格', $ => {
  scene($, SONG, 'heart');
  $('S.vary = false; build()');
  same($('[world.kind, world.st.filter(s => s.first).length]'), ['mural', 2]);
  /* 上次唱的字早淡掉了，再唱到时不能又整句冒出来 */
  same($('world.st.every((s, i, A) => !!s.left === (!!s.first && A[i - 1].kind !== "line"))'), true);
  const P = $('world.st.filter(s => s.kind === "line").map(s => s.x + "," + s.y)');
  same([P[6], P[7], new Set(P).size], [P[0], P[1], 6]);
  /* 退得再远，一格也不小于画面的三成 */
  same($('world.st.every(s => s.kind === "end" ? s.z > 0.3 : s.z === 1)'), true);
  /* 间奏长，多停几站，一站一格，都不重叠；尾奏长，最后几秒才是片尾 */
  $(`dur = 90; S.lines.forEach((x, i) => (x.t = i < 4 ? 4 + i * 4 : 40 + i * 4)); S.lines.forEach(x => (x.e = x.t + 3)); S.vary = true; build()`);
  for (const [style, kind] of [['heart', 'mural'], ['travel', 'road']]) {
    $(`S.style = '${style}'; build()`);
    const R = $('world.st.map(s => [s.kind, s.t, s.x + "," + s.y, s.z])'),
      mid = R.filter(s => s[0] === 'rest' && s[1] < 56);
    same([$('world.kind'), mid.length > 2, mid.every(s => s[3] === 1)], [kind, true, true]);
    const A = R.filter(s => s[0] !== 'end');
    same(new Set(A.map(s => s[2])).size, A.length);
    if (R.at(-1)[0] === 'end') same(R.at(-1)[1] >= 90 - 12, true);
  }
  $(`dur = 60; draw(${JSON.stringify(SONG)}, 'heart')`);
  /* 拿自己的照片、视频当背景时，走着看 */
  same($('(S.lines.forEach(x => (x.at = "city")), build(), world.kind)'), 'road');
});
test('同一句再唱到换个画面：大画上下一句总在隔壁，排得满满的；长卷里照片或放法不重样；关掉就还是原来那样', $ => {
  const L = ['夜里的街灯还亮着', '请你给我一朵玫瑰', '星星落进海里面', '我们跳舞到天亮', '火车开过旧车站', '请你给我一朵玫瑰', '星星落进海里面', '我们跳舞到天亮', '把名字写在雪地'];
  scene($, L, 'heart');
  /* 唱完就差不多结束，没有尾奏 */
  $('dur = 38; build()');
  const st = `world.st.filter(s => ['title', 'line'].includes(s.kind))`;
  same($(`[${st}.length, world.st.filter(s => s.first).length, ${st}.every((s, i, A) => !i || Math.abs(Math.hypot(s.x - A[i - 1].x, s.y - A[i - 1].y) - STEP) < 1e-9)]`), [10, 0, true]);
  /* 十格排成四列三行，空的两格也有东西 */
  same($(`[world.spare.length, new Set([...${st}, ...world.spare].map(s => s.x + ',' + s.y)).size]`), [2, 12]);
  const look = `(s => JSON.stringify([s.pics.map(p => [p.id, p.n]), s.form, s.sc.pl]))`;
  for (const id of ['heart', 'travel']) {
    $(`S.style = '${id}'; S.vary = true; build()`);
    same([1, 2, 3].map(i => $(`${look}(world.st.find(s => s.L === show[${i}])) !== ${look}(world.st.find(s => s.L === show[${i + 4}]))`)), [true, true, true]);
    $('S.vary = false; build()');
    if (id === 'heart') same([1, 2, 3].map(i => $(`world.st.find(s => s.L === show[${i}]).pics.map(p => p.id + p.n).join() === world.st.find(s => s.L === show[${i + 4}]).pics.map(p => p.id + p.n).join()`)), [true, true, true]);
  }
  same([$('cleanProject({ lines: [{ text: "a" }] }).vary'), $('cleanProject({ vary: true, lines: [{ text: "a" }] }).vary'), $('blank().vary')], [false, true, true]);
});
test('人指定的地方、照片、放法都照着来；换一批以后，指定过的不变；换成字幕，画还是那幅画', $ => {
  scene($, SONG);
  const at = i => $(`(s => [s.sc.pl, s.pics[0]?.id ?? '', s.form])(world.st.find(q => q.L === show[${i}]))`);
  $(`Object.assign(S.lines[3], { at: 'city', icon: 'c:cat:1', shot: 'note' }); S.lines[5].icon = 'none'; S.seed = 3; build()`);
  same([at(3), at(5)[1], at(2)[1]], [['city', 'cat', 'note'], '', 'lion']);
  const was = $('world.st.map(s => [s.x, (s.pics || []).map(p => p.id)])');
  same($(`(S.mode = 'sub', build(), world.st.map(s => [s.x, (s.pics || []).map(p => p.id)]))`), was);
});
test('逐词出现：中文按词、英文按单词；“的”“了”跟着前一个词；一句的字一个不少、按唱的先后出来，唱完都还在；能存能读', $ => {
  scene($, SONG);
  $(`var cache = new Map(); ${source('picture/letters')}`);
  const C = x => {
    const L = [{ text: x, tr: '', sec: 0, t: 2, wt: [...x].map((_, k) => 2 + k * 0.3) }];
    return $(`(S.lines = ${JSON.stringify(L)}, build(), cache.clear(), clumps({ i: 't${x.length}', W: show[0].W }).map(p => p.map(w => w.w).join('').trim()))`);
  };
  same(C('火车开过秋天的田野')[0], '火车');
  same(C('一只狮子躺在草原上').slice(0, 2), ['一只', '狮子']);
  same(C('火车开过秋天的田野').some(x => x[0] === '的'), false);
  same(C('火车开过秋天的田野').join(''), '火车开过秋天的田野');
  same(C('We dance under the moonlight'), ['We', 'dance', 'under', 'the', 'moonlight']);
  same($(`cleanProject({ mode: 'word', lines: [{ text: '啊', t: 1 }] }).mode`), 'word');
  /* 画还是那幅画，只是字换了放法 */
  $(`draw(${JSON.stringify(SONG)}, 'travel')`);
  const was = $('world.st.map(s => [s.sc.pl, (s.pics || []).map(p => p.id)])');
  same($(`(S.mode = 'word', build(), world.st.map(s => [s.sc.pl, (s.pics || []).map(p => p.id)]))`), was);
  /* 照片认出来的词整个在一组里；每一组都分得到地方，合起来正好是原句 */
  $(`${source('picture/spell')}`);
  const G = $(`world.st.filter(s => s.kind === 'line').map(s => [groupsOf(s).map(p => p.map(w => w.w).join('')), s.L.W.map(w => w.w).join(''), groupsOf(s).flat().every((w, i, A) => !i || w.t >= A[i - 1].t)])`);
  for (const [A, whole, order] of G) same([A.join(''), order], [whole, true]);
  same(G[2][0].slice(0, 1), ['狮子']);
});
test('字和图互动：英文换字母、中文换字、枪会喷字；不连着用同一种；关掉就没有；人指定的照着来', $ => {
  scene($, SONG);
  $(`var cache = new Map(); ${source('picture/letters')}; ${source('picture/spell')}`);
  const A = L => {
    $(`draw(${JSON.stringify(L)}, 'travel')`);
    return $(`world.st.filter(s => s.kind === 'line').map(s => [swapAt(s)?.p.id, s.L.W[swapAt(s)?.w]?.w, actOf(s)?.kind])`);
  };
  const E = A(['I like your look', 'love me tonight', 'kill me with a knife', '月亮掉进海里', '我爱你', '随便说说的话', 'gun in my hand bang bang']);
  same(E.map(x => x[0]), ['sunglasses', 'rose', 'sword', 'moon', null, null, null].map(x => x ?? undefined));
  same([E[0][1], E[1][1], E[3][1], E[6][2]], ['look', 'love', '月', 'shoot']);
  /* 爱换成一朵玫瑰，读的人看不出是爱字，不换 */
  same(E[4][1] === '爱', false);
  const many = A(Array.from({ length: 30 }, (_, i) => ['love me now', '月亮出来了', 'look at me', '星星亮了'][i % 4] + ' '.repeat(i % 3) + 'abcdefghij'[i % 10]));
  same(many.filter((x, i) => i > 1 && x[2] && x[2] === many[i - 1][2] && x[2] === many[i - 2][2]).length < 12, true);
  same(A(['火车开过田野', '平常的日子里']).map(x => x[0]), [undefined, undefined]);
  /* 换掉一个字母，别的字一个不少 */
  same($(`(S.play = false, draw(['I like your look', '月亮'], 'travel'), world.st.filter(s => s.kind === 'line').map(s => actOf(s)))`), [null, null]);
  same($(`(S.lines[0].act = 'swap', build(), actOf(world.st.find(s => s.kind === 'line')).kind)`), 'swap');
});
test('歌词贴整首、只做一段：听得出唱的是第几句到第几句；没人唱的说得出来', $ => {
  const ws = 'one two three four five six seven eight nine ten'.split(' '),
    tokens = [...ws.map(w => '▁' + w), '<blk>'],
    lines = [['one', 'two'], ['three', 'four'], ['five', 'six'], ['seven'], ['three', 'four'], ['nine', 'ten']],
    c = vm.createContext({ console, TextDecoder, TextEncoder, setTimeout, clearTimeout, self: {}, ort: { env: { wasm: {} } } }),
    got = [];
  c.self.postMessage = d => got.push(d);
  vm.runInContext(source('song/scribe') + source('song/aligner-worker') + ';eval(ALIGNER_SRC)', c);
  const ask = data => (c.self.onmessage({ data }), got.pop()),
    /* 这一段里唱的是第 3 到第 5 句 */
    hits = ['five', 'six', 'seven', 'three', 'four'].map((w, i) => [20 + i * 18, { [ws.indexOf(w)]: 0.9 }]),
    M = $(heardAs(tokens, 10, 125, hits));
  ask({ type: 'init', tokens });
  ask({ type: 'recall', key: 1, T: M.T, lp: Uint8Array.from(M.lp).buffer, langs: 'en' });
  const q = ask({ type: 'where', key: 1, lines });
  same([q.i, q.j, q.v > 2], [2, 4, true]);
  const N = $(heardAs(tokens, 10, 125, []));
  ask({ type: 'recall', key: 2, T: N.T, lp: Uint8Array.from(N.lp).buffer, langs: 'en' });
  same(ask({ type: 'where', key: 2, lines }).v < 2, true);
  $(`var canKeep = true, bits = () => {}, fft = () => {}, ENGINE = {}; ${source('song/align')}`);
  same($(`(dur = 30, [[], [{ p: 0.1 }, { p: 0.4 }, { p: 0.4 }, { p: 0.4 }], Array(5).fill({ p: 0.45 }), Array(4).fill({ p: 0.9 })].map(noVoice))`), [true, true, false, false]);
});
test('自己换图：后面几样也能换、能去掉；哪个字换成哪张图照人的来；字改过就不算；存得住、坏的不要', $ => {
  scene($, SONG);
  $(`var cache = new Map(); ${source('picture/letters')}; ${source('picture/spell')}`);
  $(`draw(['月亮掉进咖啡杯里', '我爱你像风一样', 'look at me'], 'night')`);
  const st = i => `world.st.find(q => q.L === show[${i}])`,
    pics = i => $(`${st(i)}.pics.map(p => [p.slot, p.id])`),
    was = pics(0);
  same([was.length > 1, was[1][0]], [true, 1]);
  $(`S.lines[0].also = { 1: 'c:cat' }; build()`);
  same([pics(0)[0], pics(0)[1]], [was[0], [1, 'cat']]);
  $(`S.lines[0].also = { 1: 'none' }; build()`);
  same(pics(0).some(p => p[0] === 1), false);
  const act = i => $(`(a => a && [a.kind, a.p?.id, a.w, a.at, a.n])(actOf(${st(i)}))`);
  $(`S.play = false; S.lines[1].swap = { w: 2, at: 0, n: 1, ch: '你', id: 'c:cat' }; S.lines[2].swap = { w: 0, at: 1, n: 2, ch: 'oo', id: 'c:moon' }; build()`);
  same([act(1), act(2)], [['swap', 'cat', 2, 0, 1], ['swap', 'moon', 0, 1, 2]]);
  const back = $(`cleanProject(JSON.parse(JSON.stringify(S))).lines.map(x => [x.also, x.swap])`);
  same(back[1][1], { w: 2, at: 0, n: 1, ch: '你', id: 'c:cat' });
  same(back[0][0], { 1: 'none' });
  same($(`cleanProject({ lines: [{ text: '我爱你', swap: { w: 9, at: 0, n: 1, ch: '你', id: 'c:cat' }, also: { 7: 'c:cat', 1: 'xx' } }] }).lines.map(x => [x.also, x.swap])`), [[undefined, undefined]]);
  $(`S.lines[1].text = '我爱她像风一样'; build()`);
  same(act(1), null);
});
test('按歌词挑风格：说的事不一样，挑的就不一样', $ => {
  scene($, SONG);
  const T = {
    sea: '海风吹过我的帆船\n阳光洒在沙滩\n听见海浪\n鲸鱼跃出大海',
    winter: '下雪了\n冬天的风很冷\n圣诞的雪花落在北方\n冰冷的手',
    heart: '后来我们分手了\n眼泪掉下来\n心碎的声音\n放手也是一种爱\n谎言和背叛',
    east: '烟雨江南\n一盏灯笼照着断桥\n琴声落入红尘\n故人西楼饮一杯酒\n山河万里不见君',
    loud: '兄弟们跟我往前冲\n钱不是规则\n街头的火烧到天亮\n不服就来战一场\n疯狂',
    dream: '昨晚我梦见你在月球上\n星星掉进银河\n我们飞过云海\n流星带走愿望',
    city: 'the city never sleeps tonight\nneon lights on the street\nI am alone drunk at midnight\ntaxi downtown',
    garden: '我喜欢你微笑的样子\n花开的下午牵手\n甜甜的告白\n亲爱的宝贝\n春天的花园'
  };
  same(Object.fromEntries(Object.entries(T).map(([k, t]) => [k, $(`rankStyles(${JSON.stringify(t)})[0]`)])), Object.fromEntries(Object.keys(T).map(k => [k, k])));
});
test('每种风格都拼得出来，用的地方、照片、颜色、放法都有；每样素材都至少有一种风格或一个地方会用', $ => {
  scene($, SONG);
  same($(`STYLES.flatMap(s => [s.props, s.flora, s.air, s.star].join(' ').split(' ')).concat(FEEL.flatMap(f => f[1]), Object.values(FEEL_ZH).flat()).filter(id => !hasCut(id))`), []);
  same($(`STYLES.flatMap(s => s.places.split(' ')).filter(id => id && !PLACES[id])`), []);
  same($(`STYLES.filter(s => s.paper.split(' ').some(k => !SKINS[k]) || s.font.split(' ').some(k => !FONTS[k]) || (s.hour || 'day').split(' ').some(k => !HOURS[k]) || Object.keys(s.form).some(f => !FORMS[f])).map(s => s.id)`), []);
  same($(`STYLES.map(s => (draw(${JSON.stringify(SONG)}, s.id), world.st.filter(q => q.kind === 'line').length)).filter(n => n !== 8)`), []);
  const used = `new Set([...STYLES.flatMap(s => [s.props, s.flora, s.air, s.star].join(' ').split(' ')), ...Object.values(PLACES).flatMap(p => [p.near, p.mid, p.air].join(' ').split(' '))])`;
  /* 手枪只在唱到的时候才出来，不拿它凑画面 */
  same($(`(u => Object.keys(CUTOUTS).filter(id => !u.has(id)))(${used})`), ['pistol']);
  same($(`Object.keys(PLACES).filter(id => !STYLES.some(s => s.places.split(' ').includes(id)))`), []);
  /* 主角的候选都当得了主角，牵过去的线都画得出来 */
  same($(`[...STYLES.flatMap(s => s.star.split(' ')), ...LEADS.flatMap(l => l[1])].filter(id => !canLead(id))`), []);
  same($(`STYLES.filter(s => !CORDS[s.cord]).map(s => s.id)`), []);
});
/* 几首写得很虚的歌，一大半句子里没有能贴照片的东西 */
const VAGUE = {
  回忆: '我还是会想起你的样子\n那天你说过的每句话\n如果时间能够倒回去\n我会不会换一种回答\n可是我们都没有回头\n别再问我为什么沉默\n有些话说了也来不及\n时间从来不等人',
  夜: '一个人走过这条长街\n灯光把影子拉得好远\n想念是一种慢性的病\n没有药也不会好起来\n我假装自己过得不错\n孤单的夜那么长\n失眠的人都一样\n你已经不再属于我',
  路: '我要去很远的远方\n不管前面有多少路\n走过一座又一座城市\n把昨天留在身后\n我不会停下脚步\n就算没有人同行\n出发就不再回头\n一路走一路唱',
  钱: '从零开始没人看好我\n现在站在最高的地方\n钱不是我要的答案\n他们说我太疯狂\n规则都是用来打破\n我是自己的王\n别拦着我往前走\n谁赢了谁说了算'
};
test('一首歌一个主角、几样道具：从头到尾同一张照片；没唱到东西的句子只用它们；不同的歌班底不一样；能指定、能不要', $ => {
  scene($, SONG);
  const R = Object.entries(VAGUE).map(([, t]) => $(`(S.seed = 1 + hashOf(${JSON.stringify(t)}) % 9973, draw(${JSON.stringify(t.split('\n'))}, rankStyles(${JSON.stringify(t)})[0]), { hero: world.hero.id, n: world.hero.n, props: world.props, P: world.st.filter(s => s.kind === 'line').map(s => [s.real, s.pics[0] && [s.pics[0].id, s.pics[0].n]]) })`));
  same(new Set(R.map(r => r.hero)).size, 4);
  for (const r of R) {
    same([r.props.length, r.props.includes(r.hero)], [7, false]);
    same(r.P.filter(([real, p]) => !real && p && p[0] !== r.hero && !r.props.includes(p[0])), []);
    same(r.P.filter(([, p]) => p?.[0] === r.hero && p[1] !== r.n), []);
  }
  /* 两首歌的道具，重样的不到一半 */
  for (const a of R) for (const b of R) if (a !== b) same([a.props, b.props, a.props.filter(id => b.props.includes(id)).length < 4][2], true);
  same($(`(S.hero = 'c:tophat:0', build(), [world.hero.id, world.hero.hold])`), ['tophat', 'hat']);
  same($(`(S.hero = 'none', build(), world.hero)`), null);
  /* 存进项目里的，不认识的不要 */
  same($(`['c:cat:1', 'none', 'c:nothing', 7].map(hero => cleanProject({ lines: [{ text: '你好' }], hero }).hero)`), ['c:cat:1', 'none', '', '']);
});
test('字写在哪样东西上：唱到路写在路牌上，唱到车站写在车票上；每样都有词能唤出来，写什么都行的那几样不挑歌词', $ => {
  scene($, SONG);
  const at = (l, k) => $(`(draw([${JSON.stringify(l)}], 'travel'), SIGNS['${k}'].re.test(S.lines[0].text))`);
  const W = { road: '走过这条街', ticket: '火车票还在', bubble: '你说过的话', tag: '你的名字', licence: '开车去兜风', strip: '我们都沉默', neon: '今晚的霓虹', memo: '别忘了我', postage: '想念你的信', board: '老师教过我', calendar: '昨天的昨天', polaroid: '你的样子', cassette: '那首老歌', lightbox: '电影落幕', news: '全世界都知道', slate: '重来一次的故事', poster: '自由的人', billboard: '大声告诉你', homework: '写在日记里', bandaid: '伤口还在疼', receipt: '花光所有的钱', chat: '手机没有消息', postmark: '在这里等你' };
  same($('Object.keys(SIGNS)'), Object.keys(W));
  for (const k in W) same([k, at(W[k], k)], [k, true]);
  same(at('天空很蓝', 'calendar'), false);
  same(at('花开了', 'receipt'), false);
  /* 照片上能写的，加上画出来的，三十样以上 */
  same($(`new Set(Object.keys(FACES).filter(k => FACES[k]).map(k => k.replace(/\\d$/, ''))).size + Object.keys(SIGNS).length >= 30`), true);
  same($(`Object.keys(FACES).filter(k => !hasCut(k.replace(/\\d$/, '')))`), []);
  same($(`[...Object.keys(OPENS), ...Object.keys(HEADS)].filter(k => !hasCut(k.replace(/\\d$/, '')))`), []);
});
test('抽象的词让字自己演：每种都认得出来，一句只演一个，别的词不乱动', $ => {
  scene($, SONG);
  const src = source('picture/collage');
  $(src.slice(src.indexOf('const spring'), src.indexOf('/* 纸面的颗粒')));
  const W = { flip: '倒回去', hide: '藏起来', erase: '忘记', echo: '重复', hollow: '空荡荡', hug: '拥抱', part: '分开', far: '遥远', near: '长大', wait: '等待', loud: '呐喊', cut: '破碎', fall: '坠落', fly: '飞', climb: '爬', jump: '跳舞', drip: '眼泪', burn: '燃烧', freeze: '冰冷', shake: '颤抖', spin: '旋转', run: '奔跑', sway: '摇晃', press: '压', shrink: '渺小', dark: '黑暗', glow: '发光', wave: '海浪', beat: '心跳' };
  same($('MOVES.map(m => m[0])').sort(), Object.keys(W).sort());
  for (const k in W) same([k, $(`moveOf([{ w: '${W[k]}' }])`)], [k, k]);
  for (const k of ['桌子', '今天', '我们', '然后', '沉默', '火车', '时光', '漂亮', '角落', '不断']) same([k, $(`moveOf([{ w: '${k}' }]) ?? ''`)], [k, '']);
  same($(`MOVES.every(([k]) => { pen.beat = { p: 1, x: 2, i: 2 }; return [0, 0.1, 0.5, 2, 9].every(a => moved(k, a, 1, 100, a, 4).length === 6 && moved(k, a, 1, 100, a, 4).every(Number.isFinite)); })`), true);
});
test('副歌再唱到，玩法换一种，主角不换', $ => {
  scene($, SONG);
  $(`var cache = new Map(); ${source('picture/letters')}; ${source('picture/spell')}`);
  const L = ['我爱你到忘了自己', '别说话让我抱紧你', '就算明天会是离别'];
  for (const id of ['garden', 'heart', 'city']) {
    const A = $(`(S.vary = true, draw(${JSON.stringify([...L, '后来我们都长大了', ...L, '有人问起你的名字', ...L])}, '${id}'), world.st.filter(s => s.kind === 'line').map(s => (a => (a ? a.kind + (a.sign || '') : '') + '|' + s.pics[0]?.id)(actOf(s))))`);
    for (const i of [0, 1, 2]) same([id, i, new Set([A[i], A[i + 4], A[i + 8]]).size > 1], [id, i, true]);
  }
});
test('换场景的走法：钻、撕、拉、推，不连着来，上一句刚唱完的不抢', $ => {
  scene($, SONG);
  for (const id of ['travel', 'memory', 'city', 'heart']) {
    const A = $(`draw(${JSON.stringify(Object.values(VAGUE).join('\n').split('\n'))}, '${id}'), world.st.map(s => [s.wipe || '', s.lead])`);
    same([id, A.filter(a => a[0]).length > 2, A.every((a, i) => !a[0] || (i > 1 && a[1] >= 0.3 && !A[i - 1][0] && !A[i - 2][0])), A.every(a => ['', 'hole', 'iris', 'tear', 'zip', 'door'].includes(a[0]))], [id, true, true, true]);
  }
});
test('大画的底纸：接连两句不一样，有的句子不垫；再唱到同一句还是那块；换一批，颜色和墙跟着换', $ => {
  const L = Array.from({ length: 40 }, (_, i) => '第' + '一二三四五六七八九十'[i % 10] + '句' + '甲乙丙丁'[Math.floor(i / 10)]);
  scene($, L);
  $('S.vary = false');
  for (const id of $(`STYLES.filter(s => s.plan === 'mural').map(s => s.id)`)) {
    $(`draw(${JSON.stringify([...L, L[0]])}, '${id}')`);
    const B = $(`world.st.filter(s => s.kind === 'line').map(s => (s.back ? s.back.kind + s.back.c : ''))`);
    same([id, B.slice(0, 40).filter((b, i) => i && b && b === B[i - 1]).length], [id, 0]);
    same([id, $(`world.st.filter(s => s.kind === 'line').slice(0, 40).filter((s, i, A) => i && (s.back?.kind || '') === (A[i - 1].back?.kind || '')).length`)], [id, 0]);
    const none = B.slice(0, 40).filter(b => !b).length;
    same([id, none > 3 && none < 16], [id, true]);
    same(B[40], B[0]);
    /* 连着换六批，六面墙各来一回 */
    same([id, $(`new Set([0, 1, 2, 3, 4, 5].map(n => ((S.seed = n), JSON.stringify(myLook().wall)))).size`)], [id, 6]);
    $('S.seed = 0');
  }
});
test('手绘线条：写了的图案都画得出来，都有风格用；接连两句不画一样的', $ => {
  const L = Array.from({ length: 40 }, (_, i) => '第' + '一二三四五六七八九十'[i % 10] + '句' + '甲乙丙丁'[Math.floor(i / 10)]);
  scene($, L);
  const used = $(`[...new Set(STYLES.flatMap(s => s.marks.split(' ')))].filter(k => k !== '-').sort().join()`);
  same(used, $(`['~under', '~ticks', '~ring', ...Object.keys(DOODLES)].sort().join()`));
  for (const id of $('STYLES.map(s => s.id)')) {
    const M = $(`draw(${JSON.stringify(L)}, '${id}'), world.st.filter(s => s.L).map(s => s.ink || '')`);
    same([id, M.filter((m, i) => i && m === M[i - 1]).length, M.filter(m => !m).length > 4], [id, 0, true]);
  }
});
test('镜头从头到尾没有顿一下：相邻两帧走的快慢差不多，停着也在慢慢挪', $ => {
  scene($, SONG);
  const src = source('picture/collage');
  $('var cv = { width: 1920, height: 1080 }');
  $(src.slice(src.indexOf('const spring'), src.indexOf('/* 纸面的颗粒')));
  $(src.slice(src.indexOf('function camAt'), src.indexOf('/* 大画上散着的')));
  for (const [id, mode] of [['travel', 'word'], ['loud', 'word'], ['travel', ''], ['loud', '']]) {
    const V = $(`(S.mode = '${mode}', draw(${JSON.stringify(SONG)}, '${id}'), world.st.forEach(s => delete s.wipe), Array.from({ length: 1500 }, (_, i) => { const a = camAt(4 + i / 60), b = camAt(4 + (i + 1) / 60); return Math.hypot(b.x - a.x, b.y - a.y) * 60; }))`);
    same([id + mode, V.filter((v, i) => i && Math.abs(v - V[i - 1]) > 0.12).length], [id + mode, 0]);
  }
});
test('声音的时钟 10 毫秒一跳，画面照样一帧一帧匀着走，也不会越走越偏', $ => {
  const src = source('core/player');
  $(`var rate = 1, viaMel = false, mel = null, p0 = 0, c0 = 0, pos = 0, dur = 300, playing = true, ac = { currentTime: 0, outputLatency: 0.03 }, real = 0, performance = { now: () => real };
    ${src.slice(src.indexOf('const heardAt'), src.indexOf('function stop()')).replace('now = ()', 'seenAt = ()')}`);
  const T = $(`(Object.assign(clock, { ms: 0, t: heardAt(), n: 0 }), Array.from({ length: 1200 }, (_, i) => { real = i * 16.667; ac.currentTime = Math.floor(real / 10) / 100; setClock(real); clock.at = real; return seenAt(); }))`),
    d = T.slice(60).map((t, i, A) => (i ? (t - A[i - 1]) * 1000 : 16.667));
  same(d.filter(x => Math.abs(x - 16.667) > 0.6).length, 0);
  same(Math.abs(T[1199] - (1199 * 0.016667 - 0.035)) < 0.006, true);
});
test('做好的图放在池子里：放满了先扔最久没用的，用过的留着', $ => {
  $(source('picture/pool') + `;var P = poolOf(3), M = 1e6 * ROOM; P.put('a', 1, M); P.put('b', 2, M); P.put('c', 3, M); P.get('a'); P.put('d', 4, M)`);
  same($(`['a', 'b', 'c', 'd'].map(k => P.get(k))`), [1, null, 3, 4]);
  same($('P.full'), 1);
});
test('实景素材：清单、文件、地方表、来源、小图对得上；提到的照片都有', $ => {
  scene($, SONG);
  const bad = [],
    from = fs.readFileSync(path.join(root, 'lib/places/SOURCES.md'), 'utf8'),
    P = $('Object.keys(PLACE_PICS)'),
    load = f => {
      const w = {};
      vm.runInNewContext(lib('places/' + f), { window: w });
      return w.PLACE_IN[f].length;
    },
    skies = $(`[...new Set([...Object.keys(HOURS), ...Object.values(SKY_OF).flat(), ...STYLES.map(s => s.sky).filter(Boolean)])]`).map(k => 'sky_' + k),
    walls = ['walls', 'table'];
  for (const id of [...P, ...skies, ...walls]) {
    if (!load(id)) bad.push(id + ' 没有图');
    if (!from.includes(`| ${id} |`)) bad.push(id + ' 来源');
  }
  same(bad, []);
  same($(`Object.values(WALL_PICS).filter(w => w[0] === 'walls').length`), load('walls'));
  /* 大画的墙、底纸、碎纸、底纸里的实景都画得出来，写了的都有风格用 */
  const murals = `STYLES.filter(s => s.plan === 'mural')`;
  same($(`[...new Set(${murals}.flatMap(s => s.walls.map(w => w[0])))].sort().join()`), $(`[...Object.keys(WALL_PICS), ...Object.keys(WEAVE)].sort().join()`));
  same($(`[...new Set(${murals}.flatMap(s => s.backs.split(' ')))].filter(k => k !== '-').sort().join()`), $(`Object.keys(BACKS).sort().join()`));
  same($(`[...new Set(${murals}.flatMap(s => s.scraps.split(' ')))].sort().join()`), $(`Object.keys(SCRAPS).sort().join()`));
  same($(`${murals}.flatMap(s => s.views.split(' ')).filter(id => !PLACES[id])`), []);
  same($(`Object.keys(SKINS).filter(k => !WALL_COL[k])`), []);
  same($('Object.keys(PLACES).sort().join() === Object.keys(PLACE_PICS).sort().join()'), true);
  same($(`Object.values(PLACES).flatMap(p => [p.near, p.mid, p.air].join(' ').split(' ')).filter(id => id && !hasCut(id))`), []);
  same($(`Object.values(PLACES).map(p => p.front).filter(id => id && !PLACES[id])`), []);
  /* 同一个词只去一个地方 */
  same($(`PLACE_LIST.flatMap(r => r[1].zh.split(' ')).filter((w, i, A) => w && A.indexOf(w) !== i)`), []);
  same(fs.readdirSync(path.join(root, 'lib/places')).filter(f => f.endsWith('.js')).length, P.length + skies.length + walls.length);
});
test('几个版本各有各的画幅、片段和样子，歌词共用一份', $ => {
  scene($, SONG);
  $(`put('${LRC}'); putOn(S, 'memory'); S.outs = [outNow(), outNow()]; turnOut(1); putOn(S, 'city'); S.mode = 'ktv'; S.ratio = 'v'; S.clip = { a: 8, b: 18 }`);
  same($(`(turnOut(0), [S.style, S.mode, S.ratio, S.clip])`), ['memory', 'word', 'h', null]);
  $(`S.lines.splice(1, 1); S.size = 1.2`);
  same($(`(turnOut(1), [S.style, S.mode, S.ratio, S.clip, S.size, S.lines.length])`), ['city', 'ktv', 'v', { a: 8, b: 18 }, 1, 3]);
  same($(`(turnOut(0), S.size)`), 1.2);
});
test('早先版本做的项目：歌词、时间、分段、自己的背景都留着，样子换成现在的', $ => {
  scene($, SONG);
  const P = $(`cleanProject({ ttl: '老歌', tpl: 'retro', theme: 'x', font: 7, ink: { c: '#ff0000', s: 1.1 }, cover: 'mabcdef', logo: { t: '@我' }, outs: [{ ratio: 'v', safe: '', clip: null, look: { tpl: 'roll' } }],
    lines: [{ text: '下雪的冬天', tr: '', t: 1, wt: [1, 1.5, 2, 2.5, 3], sec: 0, cho: true, style: 4, cb: 'x', bg: 'mabcdef', em: { 0: 'big' } }, { text: '雪花落在北方', t: 5, sec: 1, seen: 'fast' }] })`);
  same([P.ttl, P.style, P.paper, P.mode, P.face, P.size], ['老歌', 'winter', 'retro', '', null, 1.1]);
  same(P.outs[0].look, { style: 'winter', paper: '', mode: 'ktv', face: null, pen: true, play: true, vary: false, size: 1 });
  same(P.lines[0], { text: '下雪的冬天', tr: '', sec: 0, t: 1, wt: [1, 1.5, 2, 2.5, 3], cho: true, at: 'mabcdef' });
  same([P.lines[1].seen, 'theme' in P, 'logo' in P, 'cover' in P], ['fast', false, false, false]);
  same($(`(P => [P.style, P.paper, P.mode])(cleanProject({ style: 'sea', paper: 'news', mode: 'sub', lines: [{ text: '啊', t: 1 }] }))`), ['sea', 'news', 'sub']);
});
/* 下面几条查页面和代码对不对得上。改界面时删了按钮、写错消息名，浏览器里往往不报错，只是点了没反应 */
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
test('图标：用到的都画了，画了的都用到', () => {
  const src = CODE.find(f => f[0] === 'icons.js')[1],
    have = [...src.matchAll(/^  (\w+): '</gm)].map(m => m[1]),
    rest = HTML + CODE.filter(f => f[0] !== 'icons.js').map(f => f[1]).join('\n'),
    used = [...HTML.matchAll(/data-i="(\w+)"/g)].map(m => m[1]);
  same([have.filter(k => !new RegExp(`data-i="${k}"|'${k}'`).test(rest)), used.filter(k => !have.includes(k))], [[], []]);
});
test('发出去的消息都有人听，听的消息都有人发', () => {
  const pick = re => new Set(CODE.flatMap(([, t]) => [...t.matchAll(re)].flatMap(m => m[1].split(' ')))),
    sent = pick(/\bemit\('([^']+)'/g),
    heard = pick(/\bbus\.on\('([^']+)'/g);
  same([[...sent].filter(x => !heard.has(x)), [...heard].filter(x => !sent.has(x))], [[], []]);
});
test('页面用的合成文件是最新的，每个脚本都合进去了', () => {
  const { jsFiles, pack } = require('../pack.js'),
    P = pack();
  new vm.Script(P['dist/app.js']);
  /* 合在一起以后，两个文件里起了一样的名字，后一个会悄悄盖掉前一个 */
  const names = [...CODE.map(f => f[1]).join('\n').matchAll(/^(?:async )?(?:function|const|let) (\w+)/gm)].map(m => m[1]);
  same(names.filter((w, i) => names.indexOf(w) !== i), []);
  same(walk(path.join(root, 'js')).map(f => path.relative(root, f).split(path.sep).join('/')).filter(f => !jsFiles.includes(f)), []);
  const old = Object.keys(P).filter(f => !HTML.includes(`"${f}"`) || !fs.existsSync(path.join(root, f)) || fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n') !== P[f]);
  if (old.length) throw Error(old.join('、') + ' 过期了，运行 node pack.js');
});
test('没有闲着的东西：起了名字的函数、按钮、图片都有人用', () => {
  const all = CODE.map(([, t]) => t).join('\n'),
    css = fs
      .readdirSync(path.join(root, 'css'))
      .map(f => fs.readFileSync(path.join(root, 'css', f), 'utf8'))
      .join('\n'),
    names = [...all.matchAll(/^(?:async )?(?:function|const|let) (\w+)/gm)].map(m => m[1]),
    ids = [...HTML.matchAll(/ id="([^"]+)"/g)].map(m => m[1]),
    count = (t, w) => t.split(new RegExp(`(?<![\\w$-])${w}(?![\\w-])`)).length - 1,
    pics = fs.readdirSync(path.join(root, 'img')),
    styles = [...fs.readFileSync(path.join(root, 'js/picture/styles.js'), 'utf8').matchAll(/\bid: '(\w+)'/g)].map(m => m[1] + '.webp');
  same(
    [
      names.filter(w => count(all, w) < 2),
      ids.filter(i => !i.startsWith('v-') && !count(all, i) && !css.includes('#' + i) && count(HTML, i) < 2),
      pics.filter(f => !HTML.includes('img/' + f) && !styles.includes(f)),
      styles.filter(f => !pics.includes(f))
    ],
    [[], [], [], []]
  );
});
test('样式表里写的名字，页面或代码里都用得到', () => {
  /* 只算真当成样式名、编号用的地方，不然“pick”“now”这种常用词碰巧出现过，就看不出它早没人用了 */
  const js = CODE.map(([, t]) => t).join('\n'),
    words = (t, re) => [...t.matchAll(re)].flatMap(m => m[1].match(/[a-zA-Z][\w-]*/g) || []),
    used = new Set([
      ...words(HTML, / (?:class|id)="([^"]+)"/g),
      ...words(js, /\bmk\(\s*'\w+',\s*([^\n]*)/g),
      ...words(js, /\bclassList\.\w+\(([^\n]*)/g),
      ...words(js, /\.(?:className|id) = ([^\n]*)/g),
      /* 画面上面那条提示，是哪一件就叫哪个名字 */
      ...words(source('ui/tip'), /\bk: '(\w+)'/g)
    ]),
    css = ['base', 'layout', 'pages', 'style', 'motion'].map(f => fs.readFileSync(path.join(root, 'css', f + '.css'), 'utf8').replace(/\/\*[^]*?\*\/|\{[^{}]*\}|url\([^)]*\)/g, ' ')).join('\n'),
    names = new Set([...css.matchAll(/[#.]([a-zA-Z][\w-]*)/g)].map(m => m[1]));
  /* 画幅的小方框是拼出来的名字：r 加上 h、v、p、s */
  same([...names].filter(n => !used.has(n) && !/^r[hvps]$/.test(n)), []);
});
test('换页面只去真有的页面：去了没有的，屏幕就是一片白', () => {
  const pages = ['home', 'song', 'proof', 'edit', 'export'];
  same(CODE.flatMap(([f, t]) => [...t.matchAll(/\bgo\('(\w+)'/g)].filter(m => !pages.includes(m[1])).map(m => `${f}：${m[1]}`)), []);
});
console.log(bad ? `\n${n} 条里有 ${bad} 条没过` : `\n${n} 条全部通过`);
process.exit(bad ? 1 : 0);
