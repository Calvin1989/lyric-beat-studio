/* 可选的真实浏览器回归测试。需 playwright-core 和 Chrome，使用独立临时配置，不碰个人项目。 */
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
function silent(name) {
  const b = Buffer.alloc(44 + 32000 * 9);
  b.write('RIFF');
  b.writeUInt32LE(b.length - 8, 4);
  b.write('WAVEfmt ', 8);
  [16, 65537, 16000, 32000, 1048578].forEach((v,i) => b.writeUInt32LE(v, 16+i*4));
  b.write('data',36);
  b.writeUInt32LE(b.length-44,40);
  return { name: name+'.wav', mimeType:'audio/wav', buffer:b };
}
const timed = name => ({ name:name+'.lrc', mimeType:'text/plain', buffer:Buffer.from('[00:01]第一句\n[00:05]第二句') });
async function run() {
  const browser = await chromium.launch({channel:'chrome'}), errors = [];
  try {
    const p = await browser.newPage({viewport:{width:390,height:844}, isMobile:true, hasTouch:true});
    const click = id => p.locator('#'+id).click();
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(12000);
    await p.goto(url);
    await p.waitForFunction(() => page === 'home');
    const png = await p.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]);
    await p.setInputFiles('#fSong',[silent('test'),timed('test'),{name:'pic.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')}]);
    await p.waitForFunction(() => page === 'edit' && S.mine.length === 1,null,{timeout:60000});
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth),390);
    /* 换一种风格 */
    if (await p.locator('#styles [data-v=garden]').isHidden()) await click('stylesMore');
    await p.click('#styles [data-v=garden]');
    assert.deepEqual(await p.evaluate(() => [S.style,world.kind]),['garden','road']);
    /* 点画面里的照片，换成猫，再把一个字换成月亮 */
    await p.evaluate(() => (stop(), seek(goodAt(show[0]))));
    await p.waitForFunction(() => pen.hits.some(h => h.i === 0 && h.slot === 0),null,{timeout:30000});
    const spot = await p.evaluate(() => {
      const r = cvRect(), o = $('stage').getBoundingClientRect(), h = pen.hits.find(h => h.i === 0 && h.slot === 0);
      return [o.left + r.x + (h.x + h.w / 2) * r.k, o.top + r.y + (h.y + h.h / 2) * r.k];
    });
    await p.touchscreen.tap(...spot);
    await p.waitForFunction(() => picking?.i === 0);
    await p.click('#picG [data-v="c:cat"]');
    await p.click('#swC button >> text=句');
    await p.click('#picG [data-v="c:moon"]');
    assert.deepEqual(await p.evaluate(() => [S.lines[0].icon,S.lines[0].swap.ch,actOf(world.st.find(s => s.L === show[0])).p.id]),['c:cat','句','moon']);
    await p.click('#picAuto');
    await click('propsX');
    assert.deepEqual(await p.evaluate(() => [S.lines[0].icon,S.lines[0].swap,picking].map(x => !x)),[true,true,true]);
    /* 点画面里的字，改一句，撤销、重做 */
    await p.touchscreen.tap(...(await p.evaluate(() => {
      const r = cvRect(), o = $('stage').getBoundingClientRect(), b = pen.box;
      for (let x = b.x + 9; x < b.x + b.w; x += 9)
        for (let y = b.y + 9; y < b.y + b.h; y += 9) {
          const q = [o.left + r.x + x * r.k, o.top + r.y + y * r.k];
          if (hitAt({ clientX: q[0], clientY: q[1] })?.text) return q;
        }
    })));
    await p.waitForFunction(() => lineOn && !picking);
    await p.fill('#edT','新内容');
    await p.locator('#edT').blur();
    await p.evaluate(() => persist());
    assert.deepEqual(await p.evaluate(() => S.lines.map(x => [x.text,x.t])),[['新内容',1],['第二句',5]]);
    await click('undo');
    assert.equal(await p.evaluate(() => S.lines[0].text),'第一句');
    await click('redo');
    /* 换个地方唱 */
    await p.click('#atD summary');
    await p.click('#atG button[data-v=snow]');
    assert.deepEqual(await p.evaluate(() => [S.lines[0].at,world.sc[0].pl]),['snow','snow']);
    /* 再做一个竖屏片段，换成另一种样子，不影响头一个 */
    await click('toExp');
    await p.click('#outsD summary');
    await p.click('#outs > button');
    await click('rgClip');
    await p.selectOption('#cFrom','1');
    assert.deepEqual(await p.evaluate(() => [S.outs.length,S.outs[0].clip,S.clip.a > 4]),[2,null,true]);
    await p.click('#eTabs button[data-k=sub]');
    await p.selectOption('#subOrigin','source');
    assert.match(await p.innerText('#subSample'),/0:05/);
    await click('expQ');
    await p.evaluate(() => persist());
    await p.reload();
    await p.waitForFunction(() => page === 'edit');
    assert.deepEqual(await p.evaluate(() => [S.lines[0].text,S.lines[0].at,S.outs.length,S.out]),['新内容','snow',2,1]);
    await p.setViewportSize({width:1366,height:768});
    await p.evaluate(() => openSide('looks'));
    await click('stylesMore');
    await p.click('#styles [data-v=memory]');
    await p.click('#skins [data-v=news]');
    await p.click('#modes [data-v=ktv]');
    assert.deepEqual(await p.evaluate(() => [S.style,S.paper,S.mode,S.outs[0].look.style,S.outs[0].look.mode]),['memory','news','ktv','garden','word']);
    /* 项目存成文件，再打开 */
    const project = p.waitForEvent('download');
    await click('prjBtn');
    await click('prjSave');
    const saved = await project;
    assert.match(saved.suggestedFilename(),/项目\.zip$/);
    await click('home');
    await p.setInputFiles('#fPrj', { name:'backup.zip', mimeType:'application/zip', buffer:await fs.readFile(await saved.path()) });
    await p.waitForFunction(() => page === 'edit' && S.file === 'test.wav');
    assert.deepEqual(await p.evaluate(() => [S.outs.length,S.mode,!!MEDIA[S.mine[0]]]),[2,'ktv',true]);
    /* 整幅画存成图片 */
    await p.evaluate(() => go('export'));
    await p.click('#eTabs button[data-k=pic]');
    const whole = p.waitForEvent('download', { timeout: 60000 });
    await click('expGo');
    assert.match((await whole).suggestedFilename(),/画报\.jpg$/);
    /* 不带歌词的再来一张，和带歌词的不是同一张图 */
    const look = () => p.evaluate(() => wholeDone.then(() => $('cprev').toDataURL('image/jpeg', .2)));
    const had = await look();
    await p.click('#wWords button:last-child');
    assert.ok((await look()) !== had,'不带歌词的和带歌词的是同一张图');
    const bare = p.waitForEvent('download', { timeout: 60000 });
    await click('expGo');
    assert.match((await bare).suggestedFilename(),/画报 无字\.jpg$/);
    /* 挑两句，一句一张：存成一个压缩包；拼成长图：存成一张 */
    await p.click('#picK button[data-k=some]');
    if ((await p.evaluate(() => someNow().length)) < 2) await p.click('#sList button[aria-pressed=false]');
    const two = p.waitForEvent('download', { timeout: 60000 });
    await click('expGo');
    assert.match((await two).suggestedFilename(),/图片 2 张\.zip$/);
    await p.click('#sWay button[data-v=long]');
    const long = p.waitForEvent('download', { timeout: 60000 });
    await click('expGo');
    assert.match((await long).suggestedFilename(),/长图\.jpg$/);
    await p.click('#eTabs button[data-k=video]');
    /* 两个版本一次导出 */
    await p.click('#v-adv');
    await p.selectOption('#outQ','small');
    const files = [];
    p.on('download', d => files.push(d));
    await click('allGo');
    await p.waitForFunction(() => !busy,null,{timeout:120000});
    await p.waitForTimeout(500);
    assert.equal(files.length,2);
    for (const d of files) {
      const bytes = await fs.readFile(await d.path());
      assert.match(d.suggestedFilename(),/\.(mp4|webm)$/);
      assert.ok(bytes.length > 1024 && bytes.readUInt32LE(0) !== 0x04034b50);
    }
    assert.deepEqual(errors,[]);
    console.log('通过：混合导入、点照片换照片、字换成图、改字和撤销、换风格、换地方、整幅画、两个版本、片段字幕、刷新恢复、项目文件往返、一次导出两个版本');
  } finally {
    await browser.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
