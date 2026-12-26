# 代码结构

[返回首页](../README.md)

原生 JavaScript，没有框架，不用编译。改完刷新网页就能看到，直接双击 `index.html` 也能跑。

每个文件开头都有一两句话，写着它管什么。这里只说大的分法和要守的规矩。

## 五层

代码在 `js/` 里分五个文件夹，排在左边的不依赖右边的：

`core → song → picture → flow → ui`

| 文件夹 | 管什么 | 先看哪个文件 |
|---|---|---|
| `core` | 项目数据、播放器、撤销、自动保存、存文件 | `state.js` 项目数据长什么样，`bus.js` 消息 |
| `song` | 读歌词、找节拍、自动分段、对时间、改歌词 | `lyrics.js` 读歌词，`formats.js` 读网易云和 Apple Music 的歌词，`align.js` 听歌对时间 |
| `picture` | 画面和导出 | `frame.js` 画出第几秒的一帧，预览和导出都用它 |
| `flow` | 放歌、示例、项目的打开和保存 | `song.js` 放歌、放歌词 |
| `ui` | 界面 | `shell.js` 换页面、开左边的栏 |

守住四条，就不会改一处坏一片：

1. 左边四层不碰页面，有事只发消息（`bus.emit`），由 `ui` 去听（`bus.on`）。所以改界面不会影响识别和画面。
2. 每份数据只有一个文件能改，别的文件只能读。要改就调用它给的函数，比如换选中的句子用 `setSel`，挪播放头用 `cue`。
3. 正在改、还没收尾的东西，听到 `flush` 消息就要自己收好。换句子、换页面、关网页之前都会发。
4. 界面各部分靠消息配合，不互相改对方的内容。选中一句时，`pick.js` 发出 `select`，列表、时间轴、右边那一栏各自更新自己。

## 界面

现在在哪个页面，记在 `page` 里，用 `go()` 换：

| `page` | 页面 | 文件 |
|---|---|---|
| `boot` | 正在打开上次的项目 | `boot.js` |
| `home` | 首页 | `home.js` 选歌和模板、`mine.js` 我的项目 |
| `song` | 歌曲和歌词 | `song.js`、`part.js` 只做一段、`online.js` 找歌词 |
| `pick` | 选模板 | `choose.js` |
| `edit` | 编辑器 | 见下 |
| `export` | 导出，盖在编辑器上的一层 | `export.js`、`range.js` 多长、`outs.js` 几个版本、`tryout.js` 先试 5 秒、`cover.js` 封面图 |

编辑器里，左边开着哪一栏记在 `side` 里，用 `openSide()` 换。画面、右边那一栏、时间轴一直都在。

| 位置 | 文件 |
|---|---|
| 左边：歌词 | `list.js`，`linemenu.js` 右键菜单，`find.js` 查找替换，`review.js` 待核对的清单 |
| 左边：模板、动画、背景 | `templates.js`、`mystyle.js`，`style.js`，`photos.js`、`sections.js` 自己的素材 |
| 左边：装饰、歌曲 | `more.js`、`extras.js`、`motif.js` 小图案（右边“选中的歌词”里那一栏也归它），`art.js`、`swap.js` |
| 中间 | `player.js`、`ratio.js` 尺寸、`place.js` 拖歌词、`crop.js` 拖照片、`safe.js` 平台按钮、`tap.js` 跟唱打点 |
| 右边：选中的歌词 | `words.js` 改字、`line.js` 时间、`emphasis.js` 重点词、`ink.js` 单独的颜色和字体、`more.js` 分段和谁唱 |
| 右边：整个视频 | `mode.js` 显示方式、`colors.js` 配色、`ink.js` 颜色大小和字体、`myfont.js` |
| 下面 | `timeline.js`、`split.js` 调高度、`shots.js` 画面那一行、`minimap.js` 全曲总览、`two.js` 整首校准、`vocals.js` 只听人声 |
| 顶上 | `project.js` 项目菜单、`past.js` 以前的版本、`skin.js` 深浅色 |

选进来、拖进来的文件都先到 `intake.js`，看是歌、歌词、照片还是项目，再交出去。“现在改的是整首、哪一段还是哪一句”只由 `aim.js` 决定：动画和背景、在画面上拖歌词、单独的颜色和字体，三处都问它。

样式也分开：`css/base.css` 是两套颜色和通用控件，想换界面的颜色只改它的开头；`layout.css` 是版面怎么分、手机上怎么摆；`pages.css` 是首页、歌曲和歌词、选模板；`style.css` 是编辑器里的每一块；`motion.css` 是界面动画。`fonts.css` 和 `zh-*.css` 是视频里用的字体。

## 画面

一帧的画法是一层套一层：`frame.js` 画一帧，`text.js` 画一句，`word.js` 画一个词。某一句有自己的颜色、底框、字体、大小，记在这一句的 `ink` 里，由 `picture/ink.js` 换上。自己定的换行记在 `br` 里，`text` 里没有换行符，`song/edit.js` 的 `withBreaks`、`takeBreaks` 管来回换。花样都写成清单，照着任意一条写一条新的，界面里会自动出现：

| 文件 | 内容 |
|---|---|
| `motions.js` | 字怎么出场，24 种 |
| `looks.js` | 字的样子，17 种 |
| `layouts.js` | 一句话怎么排，15 种 |
| `combos.js` | 把上面三样配成一套 |
| `meaning.js` | 哪个词配哪个图案、哪个词怎么动。想多认一个词，在那一行加上就行 |
| `motifs.js` | 小图案的画法 `STYLE`、怎么出现 `PUTS`。图案的形状在 `lib/pictures.js` |
| `weather.js` | 雨、雪、花瓣、落叶、流星 |
| `scenes.js` | 背景。新的写在最后面：旧项目记的是第几个，插在中间会乱 |
| `templates.js` | 整套模板。`set` 写整首的设置，`like` 写哪些歌词适合它，`ver`、`cho` 写主歌和副歌用哪种花样配哪张背景。再在 `img/` 里放一张同名的 `.webp` 小图，给首页用 |

## 别的

| 位置 | 内容 |
|---|---|
| `engine/` | 识别模型，不用改。`zh` 开头的是中文，歌词里有中文才载入 |
| `lib/` | 生成 MP4 的库，9534 个汉字的笔顺，167 个小图案 |
| `sw.js` | 让在线版断网也能用。换了 `engine/` 或 `lib/` 里的文件，要把里面 `BIG` 的编号加一，不然用过的人还是旧的 |
| `img/`、`icon.svg` | 首页的样片和小图，图标 |
| `THIRD_PARTY.md`、`licenses/` | 第三方内容清单和授权原文 |

## 测试

在项目根目录运行 `node test/run.js`，不用装东西。它查读歌词、改歌词、改时间、存字幕对不对，也查页面和代码对不对得上：按钮、消息名有没有写错，有没有没人用的文件、函数、按钮和图片。
