<div align="center">

<img src="docs/logo.svg" width="72" alt="">

# 歌词卡点台

放一首歌，贴上歌词，每个字自动对上唱的那一刻，做成一支歌词视频。

[![在线试用](https://img.shields.io/badge/在线试用-打开就能用-555?labelColor=ff6b35)](https://calvin1989.github.io/lyric-beat-studio/)
[![Stars](https://img.shields.io/github/stars/Calvin1989/lyric-beat-studio?label=Stars&color=555&labelColor=555)](https://github.com/Calvin1989/lyric-beat-studio/stargazers)

简体中文 | [English](README.en.md)

</div>

<img src="docs/hero.webp" width="100%" alt="成片页：中间是视频，右边打开了换样子的面板">

放歌，挑样子，就能看成片。哪里不满意，再点开改。歌曲和歌词都在你自己的电脑上处理，不上传，不用注册。

## 功能

- **自动对时间**：听出每个字唱在哪一秒，中文、英文、中英混唱都可以
- **好改**：哪句不准，跟着歌敲几下空格；改了歌词，没改的句子不受影响；同一个错字一次全改掉
- **不怕改坏**：边改边存，每隔几分钟自动留一个旧版本，随时能找回来
- **能换音源**：做完再换高清版、伴奏版，歌词和时间都留着
- **只听人声**：去掉伴奏再听，含糊的地方也能对准
- **八套模板**：按歌词推荐一套，点一下整首一起换，也能只改一句、一段
- **自己的素材**：照片、视频、字体、水印都可以放进来
- **中文书写**：毛笔按真实笔顺写，还有竖排信笺和印章
- **四种画幅**：横屏、竖屏、3:4、方形，竖屏能看平台按钮大概挡住哪里
- **不只是视频**：还能导出字幕（SRT、ASS、LRC）、背景透明的视频和封面
- **断网可用**：识别模型下载一次，之后不联网也能做

## 模板

同一句歌词，八套样子。

<img src="docs/templates.webp" width="100%" alt="简洁字幕、滚动歌词、黑胶唱片、日落旅途、手写情书、水墨国风、节奏海报、霓虹夜色">

## 怎么用

打开[在线版](https://calvin1989.github.io/lyric-beat-studio/)就能用。想放在自己电脑上，[下载 ZIP](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip)，解压后用 Chrome 或 Edge 打开 `index.html`。

1. 选一首歌，贴上歌词，点“开始”
2. 趁它听歌，挑一个样子
3. 听完自动打开成片。没问题就点右上角“导出”

| 挑样子 | 改歌词 |
|---|---|
| <img src="docs/pick.webp" alt="边听歌边挑样子"> | <img src="docs/proof.webp" alt="点中一句歌词，可以听、重新对准、改字、换样子"> |

哪句没对准，点那句的“重新对准”。歌会放慢，听到一个字按一下空格。

<img src="docs/tap.gif" width="100%" alt="跟着歌按空格，重新对准一句歌词">

更细的用法看[使用说明](docs/guide.md)。

## 常见问题

**第一次为什么要等？** 在线版要先下载识别模型，全部约 125 MB，只下载这首歌用得到的语言。之后听一首歌大约一两分钟。

**日文、韩文歌能用吗？** 能做视频，但不会自动对时间，要跟着歌按空格点一遍。

**没有歌词能自动听写吗？** 不能，要先贴歌词，或者导入 LRC、SRT。

**手机上没有声音？** 请用最新版 Chrome 或 Edge 导出。有的浏览器只能编 Opus 格式的声音，部分手机放不了，导出页会提醒你。

**做出来的视频能商用吗？** 自带的字体、模型、背景和动画都可以商用。歌曲、歌词、照片和你自己导入的字体，要另外确认有权使用。

## 参与

遇到问题或者想要新功能，[提一个 Issue](https://github.com/Calvin1989/lyric-beat-studio/issues)。想改代码，先看[代码结构](docs/code.md)：原生 JavaScript，没有框架，不用编译。

## 授权

用到的模型、字体和运行库列在 [THIRD_PARTY.md](THIRD_PARTY.md)，都允许商用，再分发时请带上 `licenses/`。图里的歌和歌词是原创的。
