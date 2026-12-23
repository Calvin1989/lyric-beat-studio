# 代码结构

[返回首页](../README.md)

代码分五层，排在左边的不依赖右边的：`core → song → picture → flow → ui`。改代码时守住三条，就不会改一处坏一片：

1. 下面四层不碰页面，有事只发消息（`js/core/bus.js`）。所以改界面不会影响识别和画面，加花样也不用动界面。
2. 每份数据只有一个文件能改，别的文件只能读。要改就调用它给的函数，比如换选中的句子用 `setSel`，挪播放头用 `cue`。
3. 两个文件不互相调用。界面各部分靠消息配合：选中一句时，`pick.js` 发出 `select`，列表、时间轴、细调各自更新自己。

| 位置 | 内容 |
|---|---|
| `index.html`、`css/style.css` | 页面结构和样式 |
| `css/motion.css`、`js/ui/motion.js` | 界面动画。想整体调快调慢，改 `motion.css` 开头的三个时间 |
| `js/core/` | 数据、播放器、撤销和自动保存、存文件。存在浏览器里的歌和照片只由 `keep.js` 读写，`awake.js` 在识别和导出时不让电脑睡着 |
| `js/picture/media.js` | 自己的照片和视频，从放进来到清掉都在这里 |
| `js/picture/rows.js` | 多行滚动、靠左滚动、底部字幕。背景照常画，歌词由它统一写上去 |
| `js/picture/extras.js` | 频谱、进度条、水印 |
| `js/picture/export.js`、`mov.js` | 导出 MP4；导出只有字的透明 MOV |
| `js/picture/reel.js` | 导出时按顺序读背景视频的每一帧。只认普通的 MP4、MOV，别的格式由 `media.js` 换回一帧一帧跳着取的办法 |
| `js/song/` | 读歌词、找节拍、自动分段、对齐、改时间、改歌词。`merge.js` 在改歌词后保住没改的句子，`subs.js` 生成字幕文件，`vocals.js` 管“只听人声” |
| `js/picture/` | 画面。`frame.js` 画一帧，`text.js` 画一句歌词，`word.js` 画一个词，`pen.js` 是画布和画笔 |
| `js/picture/motions.js` | 字怎么出场，24 种 |
| `js/picture/looks.js` | 字的样子，17 种 |
| `js/picture/layouts.js` | 一句话怎么排，15 种 |
| `js/picture/blend.js` | 每种背景里，字怎么融进去 |
| `js/picture/cuts.js`、`burst.js` | 换段转场、副歌开头炸开重拼 |
| `js/picture/album.js` | 照片怎么动 |
| `js/picture/strokes.js`、`seal.js`、`letter.js` | 毛笔笔顺、印章、竖格信笺 |
| `js/song/voice.js` | 听每个词唱得多响、拖多长 |
| `js/picture/gaps.js` | 前奏、间奏、片尾的画面 |
| `js/picture/combos.js` | 一键花样，把上面三样配成一套 |
| `js/picture/scenes.js`、`motifs.js`、`theme.js` | 背景、小图案、配色 |
| `js/flow/` | 放歌、示例、项目。`pack.js` 收好和打开一个项目，存成文件（`project.js`）和“我的项目”（`shelf.js`）都用它；`clean.js` 检查别人给的项目文件 |
| `sw.js`、`js/core/offline.js` | 在线版把页面和识别模型存进浏览器，断网也能用。换了 `engine/` 或 `lib/` 里的文件，要把 `sw.js` 里 `BIG` 的编号加一，不然用过的人还是旧的 |
| `js/ui/` | 每一步的界面各一个文件：`start` 放歌，`list` 和 `tap` 对节拍，`style`（花样和背景）、`colors`、`more`、`mode`、`extras`、`photos`、`myfont`、`sections`、`mystyle` 选样子，其中“现在改的是整首、哪一段还是哪一句”只由 `aim` 决定，会动的小样在 `tiles`，`ratio`、`safe` 画幅和参考线，`export` 导出，`shelf` 我的项目，`vocals` 只听人声；细调在 `line` 和 `timeline`；`pick` 管选中了哪句 |
| `engine/` | 语音识别模型和运行库，不用改。`zh` 开头的是中文，只在歌词里有中文时才载入 |
| `lib/mp4-muxer.js` | 生成 MP4 文件的库 |
| `lib/strokes.js` | 9534 个汉字的笔顺，歌词里有中文才载入 |
| `css/fonts.css`、`css/zh-*.css` | 视频里用的字体 |
| `THIRD_PARTY.md`、`licenses/` | 第三方内容清单和授权原文 |

想加一种花样，照着 `motions.js`、`looks.js`、`layouts.js` 里任意一条写一条新的，界面里会自动出现。
