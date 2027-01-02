/* 把页面用的脚本和样式各合成一个文件，放进 dist/。网页只载这两个，打开就快：一百多个小文件一个个要，国内要等十几秒。
   改了 js/ 或 css/ 里的东西以后，在项目根目录运行 node pack.js；忘了的话 node test/run.js 会提醒。
   不用装东西。只去掉单独成行的注释，别的原样接在一起，所以出错时也看得懂 */
const fs = require('fs'),
  path = require('path'),
  read = f => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n');
/* 先后顺序有讲究：后面的会用到前面的。新加的文件写进来。
   mp4-muxer 开头写着 'use strict'，不能排第一个，不然整个文件都按严格的来 */
const JS = {
    lib: 'cutouts places mp4-muxer',
    'js/core':
      'util bus state player keep store past files awake offline',
    'js/song': `
      lyrics formats beats sections part timing edit aligner-worker scribe compare align vocals online merge
      subs check`,
    'js/picture': `
      pen pool color skins fonts place meaning cutouts places land styles feel cast world weather letters signs play spell walls
      doodle hero wipe collage scroll reel media rows frame snip peek clip export`,
    'js/flow':
      'demo look outs song zip clean pack project shelf swap',
    'js/ui': `
      dom skin icons motion shell pick player vocals home mine part song intake online words review list
      linemenu find line tap timeline shots own pic lead swapin spot looks type track ratio proof miss tune tip
      range outs cover some export project past swap keys boot`
  },
  CSS = 'base layout pages style motion';
const jsFiles = Object.entries(JS).flatMap(([d, s]) => s.trim().split(/\s+/).map(f => `${d}/${f}.js`)),
  cssFiles = CSS.split(' ').map(f => `css/${f}.css`),
  bare = t => t.replace(/^[ \t]*\/\*(?:[^*]|\*(?!\/))*\*\/[ \t]*\n/gm, '');
/* 返回 { 文件名: 内容 } */
const pack = () => ({
  'dist/app.js': jsFiles.map(f => (f.startsWith('lib/') ? read(f).trimEnd() : `/* ${f} */\n` + bare(read(f)).trimEnd())).join('\n;\n') + '\n',
  'dist/app.css': cssFiles.map(f => bare(read(f)).trimEnd()).join('\n') + '\n'
});
if (require.main === module) {
  fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
  for (const [f, t] of Object.entries(pack())) {
    fs.writeFileSync(path.join(__dirname, f), t);
    console.log(f, Math.round(t.length / 1000) + 'K');
  }
}
module.exports = { jsFiles, pack };
