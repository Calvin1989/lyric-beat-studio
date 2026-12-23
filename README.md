<div align="center">

<img src="docs/logo.svg" width="88" alt="歌词卡点台">

# 歌词卡点台

**放一首歌，贴上歌词，每个字自动对上唱的那一刻，做成一支歌词视频。**

[![在线试用](https://img.shields.io/badge/在线试用-打开就能用-ff6b35)](https://calvin1989.github.io/lyric-beat-studio/)
[![Stars](https://img.shields.io/github/stars/Calvin1989/lyric-beat-studio?label=Stars&color=f0a92e)](https://github.com/Calvin1989/lyric-beat-studio/stargazers)
[![最近更新](https://img.shields.io/github/last-commit/Calvin1989/lyric-beat-studio?label=最近更新&color=3a7bd5)](https://github.com/Calvin1989/lyric-beat-studio/commits/main)
![歌曲不上传](https://img.shields.io/badge/歌曲-不上传-2ea44f)

简体中文 ｜ [English](README.en.md)

[在线试用](https://calvin1989.github.io/lyric-beat-studio/) · [功能](#功能) · [快速开始](#快速开始) · [常见问题](#常见问题) · [使用说明](docs/guide.md)

<img src="docs/workbench.gif" width="100%" alt="从放歌、对节拍、选样子到导出的完整操作">

<sub>从放歌到导出的实际操作，等待识别的那一段加快了。</sub>

</div>

## 功能

**对时间**

- 自动听出每个字唱在哪一秒，中文、英文、中英混唱都可以
- 哪句不准，跟着歌敲几下空格就能改好
- 改了歌词，没改的句子时间和样子都不变，只重新听改过的几句

**做画面**

- 22 套文字花样，也能用 24 种出场、17 种字的样子、15 种排列自己搭
- 13 种会跟着音乐动的背景，也可以放自己的照片、视频和字体
- 毛笔逐笔书写、竖排书信、印章，9534 个汉字按真实笔顺写
- 副歌自动加强，换段有 6 种转场

**拿去发**

- 1080p MP4，横屏、竖屏、3:4、方形四种画幅
- 竖屏能看到抖音、小红书的按钮大概会挡住哪里
- 只要字幕也行：SRT、逐字变色的 ASS、LRC
- 黑底和绿幕背景，方便叠到剪映、Premiere 里

**放心用**

- 歌曲、歌词都留在你的电脑上，不上传，不用注册
- 下载下来断网也能用，不用安装

## 效果

### 文字花样

<img src="docs/effects.webp" width="100%" alt="十二种文字花样的动画">

### 换段转场

<img src="docs/cuts.webp" width="100%" alt="六种转场的动画">

### 四种画幅

换画幅时，文字和背景会按新的尺寸重新排。

<img src="docs/formats.webp" width="100%" alt="横屏、竖屏、3:4、方形四种画幅的画面">

## 快速开始

**在线用**：打开[在线版](https://calvin1989.github.io/lyric-beat-studio/)，点“先看个示例”，或者直接放自己的歌。

**下载用**：[下载 ZIP](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip)，解压，用电脑上的 Chrome 或 Edge 打开 `index.html`。

一共四步：

<img src="docs/steps.webp" width="100%" alt="放歌、对节拍、选样子、导出四个步骤的界面">

哪句没对准，点它，再点“跟着点”。歌会放慢，听到一个字按一下空格：

<img src="docs/tap.gif" width="100%" alt="跟着歌按空格，重新对准一句歌词">

每一步的详细用法看[使用说明](docs/guide.md)。

## 常见问题

<details>
<summary><b>第一次识别为什么要等一会儿？</b></summary>

在线版要先下载识别模型，全部约 125 MB，只下载这首歌用得到的语言。之后听一首歌大约一两分钟。下载到电脑上用就不用等模型。

</details>

<details>
<summary><b>日文、韩文歌能用吗？</b></summary>

能做视频，但不会自动对时间。第 2 步会让你跟着歌点一遍，唱到哪句按一下空格。

</details>

<details>
<summary><b>没有歌词，能自动听写吗？</b></summary>

不能，要先贴歌词。带时间的 LRC、SRT 也可以直接导入。

</details>

<details>
<summary><b>导出的视频在手机上没有声音？</b></summary>

请用最新版 Chrome 或 Edge 导出。有的浏览器只能编 Opus 格式的声音，部分手机放不了，第 4 步会提醒你。

</details>

<details>
<summary><b>做出来的视频能商用吗？</b></summary>

自带的字体、模型、背景和动画都可以商用，清单在[第三方内容](THIRD_PARTY.md)。歌曲、歌词、照片和你自己导入的字体，要另外确认有权使用。

</details>

## 参与

- 遇到问题或者想要新功能，[提一个 Issue](https://github.com/Calvin1989/lyric-beat-studio/issues)
- 想改代码，先看[代码结构](docs/code.md)。原生 JavaScript，没有框架，不用编译。加一种花样，照着现有的写一条就行

## 授权

项目里用到的模型、字体和运行库都允许商用，来源和授权见 [THIRD_PARTY.md](THIRD_PARTY.md)，再分发时请带上 `licenses/`。

图里的歌和歌词都是原创的。

---

<div align="center">

如果它帮到了你，欢迎点一个 Star，让更多人看到。

</div>
