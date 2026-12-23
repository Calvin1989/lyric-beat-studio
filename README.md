<div align="center">

# 歌词卡点台

**放一首歌，贴上歌词，每个字自动踩上节拍，变成一支歌词视频。**

全程在浏览器里完成，歌曲不上传，不用装软件，不用注册。

[在线试用](https://calvin1989.github.io/lyric-beat-studio/) ｜ [下载](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip) ｜ [English](README.en.md)

<img src="docs/workbench.gif" width="100%" alt="从放歌、对节拍、选样子到导出的完整操作">

<sub>从放歌到导出的实际操作，等待识别的那一段加快了。</sub>

</div>

## 为什么用它

- **不用手打时间轴**：它自己听出每个字唱在哪一秒，中文、英文、中英混唱都可以。
- **不只是字幕**：字会从山后升起、映在海面上、被灯球扫亮，到副歌炸开再拼成下一句。
- **歌留在自己电脑上**：识别模型就在项目里，断网也能用。
- **能拿去发**：导出 1080p 的 MP4，横屏发 B 站、YouTube，竖屏发抖音、小红书。

## 四步做完

<img src="docs/steps.webp" width="100%" alt="放歌、对节拍、选样子、导出四个步骤的界面">

每一步怎么用，看[使用说明](docs/guide.md)。

## 哪句不准，跟着敲一遍

点那句歌词，歌会放慢，听到一个字按一下空格。按完马上放给你听，对了就过。

<img src="docs/tap.gif" width="100%" alt="跟着歌按空格，重新对准一句歌词">

## 文字花样

22 套现成的，点一下整首歌就换。也可以自己搭：24 种出场、17 种字的样子、15 种排列。

<img src="docs/effects.webp" width="100%" alt="十二种文字花样的动画">

中文歌还有毛笔逐笔书写、竖排书信和印章，9534 个汉字按真实笔顺写出来。

## 换段转场

换到下一段时，画面会撕开、翻页、烧穿，或者从一个字母里穿过去。

<img src="docs/cuts.webp" width="100%" alt="六种转场的动画">

## 竖屏也重新排版

<img src="docs/vertical.webp" width="100%" alt="五张竖屏画面">

13 种背景都会跟着音乐动，也可以换成自己的照片和视频。

## 开始用

**在线用**：打开[在线版](https://calvin1989.github.io/lyric-beat-studio/)。第一次识别要先下载模型，请等一会儿。

**下载用**：

1. [下载 ZIP](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip)，解压。
2. 用电脑上的 Chrome 或 Edge 打开 `index.html`。
3. 点“先看个示例”，或者直接放自己的歌。

## 更多

- [使用说明](docs/guide.md)：四步的详细用法、快捷操作、保存项目
- [代码结构](docs/code.md)：原生 JavaScript，没有框架，不用编译。想加一种花样，照着现有的写一条就行
- [第三方内容](THIRD_PARTY.md)：用到的模型、字体和运行库都允许商用，再分发时请带上 `licenses/`

图里的歌和歌词都是原创的。用别人的歌做视频，公开发布前请确认有权使用。

如果它帮到了你，欢迎点一个 Star。
