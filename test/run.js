/* 回归测试：读歌词、改歌词、改时间、存字幕。不用装东西，在项目根目录运行 node test/run.js
   只测数据，不测画面。以后修了什么问题，在这里加一条，免得又坏回去 */
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  root = path.join(__dirname, '..');
const FILES = ['core/util', 'core/bus', 'core/state', 'song/lyrics', 'song/timing', 'song/edit', 'song/merge', 'song/sections', 'song/subs', 'song/check', 'song/online'];
/* 每条测试都用一份全新的环境 */
function fresh() {
  const c = vm.createContext({ console, Intl, TextDecoder, setTimeout, clearTimeout });
  vm.runInContext(
    `var window = globalThis, dur = 60, pos = 0, onsets = [], commit = () => {}, now = () => pos;
     ${FILES.map(f => fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8')).join('\n')}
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
  same($(`parse('[00:01.00]君を見つけた\\n[00:01.00]kimi wo mitsuketa\\n[00:01.00]找到了你\\n[00:05.00]次の行').map(x => [x.text, x.tr])`), [
    ['君を見つけた', 'kimi wo mitsuketa / 找到了你'],
    ['次の行', '']
  ]);
});
test('作词作曲写成 0 秒，不会混进译文，也不会吞掉第一句', $ => {
  same($(`parse('[00:00.00]晴天 - 某人\\n[00:00.00]作词：甲\\n[00:00.00]作曲：乙\\n[00:00.00]第一句\\n[00:05.00]第二句').map(x => [x.text, x.tr])`), [
    ['第一句', ''],
    ['第二句', '']
  ]);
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
test('片段的字幕不会超出片段', $ => {
  $(`put('${LRC}')`);
  for (const b of [8.12, 8.25, 9, 13.04])
    if ($(`subLines({ a: 4, b: ${b} }).some(x => x.end > ${b} - 4 + 1e-6 || x.t >= x.end || x.W.some(w => w.t > x.end))`)) throw Error('片段到 ' + b + ' 秒时越界');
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
  $(`put('${LRC}'); S.clip = { a: 3, b: 13 }; S.outs = [{ ratio: 'h', safe: '', clip: null }, { ratio: 'v', safe: '', clip: { a: 8, b: 18 } }]; mapTimes(t => t + 2)`);
  same($('[S.clip, S.outs[0].clip, S.outs[1].clip]'), [{ a: 5, b: 15 }, null, { a: 10, b: 20 }]);
});
test('导出前能查出：没时间、没听清、排在歌外面、切断', $ => {
  $(`put('${LRC}\\n[01:10.00]多出来的一句'); S.lines[0].t = null; S.lines[1].weak = true; build()`);
  same($('checkUp().map(x => x.k)'), ['none', 'weak', 'out']);
  same($('checkUp().map(x => x.I)'), [[0], [1], [4]]);
  same($('checkUp({ a: 13.5, b: 30 }).some(x => x.k === "cut")'), true);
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
    [['近', true, 2, '['], ['远', false, 2, '甲'], ['', false, 1, '丙']]
  );
  same($('rankLyrics({ error: 1 }, 180)'), []);
});
console.log(bad ? `\n${n} 条里有 ${bad} 条没过` : `\n${n} 条全部通过`);
process.exit(bad ? 1 : 0);
