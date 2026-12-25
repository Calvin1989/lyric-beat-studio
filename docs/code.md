# 代码结构

[返回首页](../README.md)

代码分五层，排在左边的不依赖右边的：`core → song → picture → flow → ui`。改代码时守住四条，就不会改一处坏一片：

1. 下面四层不碰页面，有事只发消息（`js/core/bus.js`）。所以改界面不会影响识别和画面，加花样也不用动界面。
2. 每份数据只有一个文件能改，别的文件只能读。要改就调用它给的函数，比如换选中的句子用 `setSel`，挪播放头用 `cue`。
3. 正在改、还没收尾的东西，听到 `flush` 消息就要自己收好。换句子、换页、关网页之前都会发。
4. 两个文件不互相调用。界面各部分靠消息配合：选中一句时，`pick.js` 发出 `select`，列表、时间轴、细调各自更新自己。

| 位置 | 内容 |
|---|---|
| `index.html` | 页面结构 |
| `css/base.css` | 界面的两套颜色（浅色、深色）和所有通用控件。想换界面的颜色，只改这个文件开头 |
| `css/layout.css`、`css/style.css` | 版面怎么分，手机上怎么摆；每一块自己的样子 |
| `css/motion.css`、`js/ui/motion.js` | 界面动画。想整体调快调慢，改 `motion.css` 开头的三个时间 |
| `js/core/` | 数据、播放器、撤销和自动保存、存文件。`past.js` 是自动留的旧版本。存在浏览器里的歌和照片只由 `keep.js` 读写，`awake.js` 在识别和导出时不让电脑睡着 |
| `js/picture/media.js` | 自己的照片和视频，从放进来到清掉都在这里 |
| `js/picture/rows.js` | 多行滚动、靠左滚动、底部字幕。背景照常画，歌词由它统一写上去 |
| `js/picture/fits.js` | 每句真画一遍，查有没有超出画面、被平台按钮挡住，以及怎么挪开 |
| `js/picture/extras.js` | 频谱、进度条、水印 |
| `js/picture/export.js`、`mov.js`、`clip.js` | 导出 MP4；导出只有字的透明 MOV；只要一段时选哪一段 |
| `js/picture/reel.js` | 导出时按顺序读背景视频的每一帧。只认普通的 MP4、MOV，别的格式由 `media.js` 换回一帧一帧跳着取的办法 |
| `js/song/` | 读歌词、找节拍、自动分段、对齐、改时间、改歌词。`merge.js` 在改歌词后保住没改的句子、换上文件里的新时间，`check.js` 在导出前找问题，`subs.js` 生成字幕文件，`vocals.js` 管“只听人声”，`online.js` 到网上搜歌词，只有人点了搜索才联网，`part.js` 只做一段时从整首歌词里挑句子 |
| `js/picture/` | 画面。`frame.js` 画一帧，`text.js` 画一句歌词，`word.js` 画一个词，`pen.js` 是画布和画笔 |
| `js/picture/motions.js` | 字怎么出场，24 种 |
| `js/picture/looks.js` | 字的样子，17 种 |
| `js/picture/layouts.js` | 一句话怎么排，15 种 |
| `js/picture/blend.js` | 每种背景里，字怎么融进去 |
| `js/picture/cuts.js`、`burst.js` | 换段转场、副歌开头炸开重拼 |
| `js/picture/album.js` | 照片怎么动 |
| `js/picture/cover.js` | 专辑封面：把封面的颜色化成流动的背景，画封面卡片。封面图由 `lyrics.js` 的 `tags` 从歌曲文件里读出来 |
| `js/picture/strokes.js`、`seal.js`、`letter.js` | 毛笔笔顺、印章、竖格信笺 |
| `js/song/voice.js` | 听每个词唱得多响、拖多长 |
| `js/picture/gaps.js` | 前奏、间奏、片尾的画面 |
| `js/picture/combos.js` | 一键花样，把上面三样配成一套 |
| `js/picture/scenes.js`、`motifs.js`、`theme.js` | 背景、小图案、配色 |
| `js/picture/templates.js` | 整套模板，以及把一套样子穿到项目上的 `dressUp` |
| `js/picture/peek.js` | 看一眼别的样子：换好、画一帧、再换回来，模板的小图用它 |
| `js/flow/look.js` | 新放的歌按歌词推荐一套模板，分好段以后再让主歌副歌各就各位 |
| `js/flow/` | 放歌、示例、项目。`pack.js` 收好和打开一个项目，存成文件（`project.js`）和“我的项目”（`shelf.js`）都用它；`swap.js` 换音源；`song.js` 里的 `whole` 是完整的歌，只做一段（`S.seg`）时，播放、识别、导出用的 `buf` 是剪出来的那一段，所有时间都从那一段的开头算；`clean.js` 检查别人给的项目文件 |
| `sw.js`、`js/core/offline.js` | 在线版把页面和识别模型存进浏览器，断网也能用。换了 `engine/` 或 `lib/` 里的文件，要把 `sw.js` 里 `BIG` 的编号加一，不然用过的人还是旧的 |
| `js/ui/` | 界面。`shell` 管换页和左边的图标栏：`home` 放歌，`pick` 选模板，`export` 导出；`lyrics`、`look`、`photo` 都是编辑器，差别只在左边开着哪一栏，画面、右边选中的这一句、时间轴一直都在。`skin` 管深浅色，画布上用的颜色也从它拿。放歌：`start`、`part`（只做一段）、`shelf`、`online`（在网上找歌词）。选模板：`choose`。左边：`list` 是歌词列表，`linemenu` 是一句的右键菜单，`find` 是查找替换，`review` 是校对清单，每一句有什么问题都问它。中间：`player`、`ratio`、`safe`、`place`（拖歌词）、`tap`（跟唱打点）。`words` 管改字，列表里原地改和右边的框是同一套；右边这一句的时间在 `line`，分段、副歌、谁唱在 `more`。“模板、文字、背景、装饰”：`templates`、`art`（专辑封面）、`style`、`mode`、`colors`、`myfont`、`extras`、`mystyle`、`more`，`looks` 写每组标题右边的现状；素材在 `photos`、`sections`。下面：`timeline`，`minimap` 是它上面的全曲总览，`two` 是整首校准，`vocals` 是只听人声。导出：`export`、`range`（导出多长）、`outs`（几个成片版本）、`tryout`（试导 5 秒）、`cover`。“现在改的是整首、哪一段还是哪一句”只由 `aim` 决定，会动的小样在 `tiles`，`pick` 管选中了哪句，`project` 是项目菜单，里面还有 `past` 和 `swap` |
| `test/run.js` | 回归测试，还会查按钮和消息名有没有写错，在项目根目录运行 `node test/run.js`，不用装东西 |
| `engine/` | 语音识别模型和运行库，不用改。`zh` 开头的是中文，只在歌词里有中文时才载入 |
| `lib/mp4-muxer.js` | 生成 MP4 文件的库 |
| `lib/strokes.js` | 9534 个汉字的笔顺，歌词里有中文才载入 |
| `css/fonts.css`、`css/zh-*.css` | 视频里用的字体 |
| `THIRD_PARTY.md`、`licenses/` | 第三方内容清单和授权原文 |

想加一种花样，照着 `motions.js`、`looks.js`、`layouts.js` 里任意一条写一条新的，界面里会自动出现。

想加一套模板，在 `templates.js` 里照着写一条：`set` 写整首歌的设置，`like` 写哪些歌词适合它，`ver`、`cho` 写主歌和副歌用哪种花样配哪张背景。背景按名字写，小图会自己画出来。

想加一种背景，写在 `scenes.js` 的最后面。旧项目里背景记的是第几个，插在中间会乱。
