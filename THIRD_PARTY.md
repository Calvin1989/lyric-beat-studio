# 第三方内容和授权

下面这些都允许商用。授权原文在 `licenses/` 文件夹，分发这个项目时要一起带上，不要删。

| 内容 | 在哪 | 来源 | 授权 | 改动 |
|---|---|---|---|---|
| 英文识别模型 | `engine/part-0` 到 `part-4` | [NVIDIA Conformer-CTC Small (en-US)](https://huggingface.co/nvidia/stt_en_conformer_ctc_small)，© NVIDIA，经 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 转成 ONNX | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 转换格式、量化、压缩分块 |
| 中文识别模型 | `engine/zh-*` | [Zipformer CTC small zh int8 2025-07-16](https://huggingface.co/csukuangfj/sherpa-onnx-zipformer-ctc-small-zh-int8-2025-07-16)，k2-fsa | Apache 2.0（`apache-2.0.txt`） | 压缩分块 |
| 人声分离模型 | `engine/part-6` 到 `part-11` | [Deezer Spleeter](https://github.com/deezer/spleeter) 2stems 的人声部分 | MIT（`spleeter.txt`） | 转成 ONNX、压缩分块 |
| 同音字表 | `engine/zh.js` | 用 [pypinyin](https://github.com/mozillazg/python-pinyin) 生成 | MIT（`pypinyin.txt`） | |
| 识别运行库 | `engine/runtime.js`、`part-5` | [onnxruntime-web](https://github.com/microsoft/onnxruntime) 1.31.1 | MIT（`onnxruntime.txt`、`onnxruntime-third-party.txt`） | 压缩分块 |
| 视频封装 | `lib/mp4-muxer.js` | [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) 5.2.2 | MIT（`mp4-muxer.txt`） | |
| 抠图模型 | `engine/cut.js` | [U²-Net](https://github.com/xuebinqin/U-2-Net) 的小号版 u2netp | Apache 2.0（`apache-2.0.txt`） | 转成 ONNX、压缩 |
| 照片素材 | `lib/cutouts/`、`lib/cutouts.js` | [iNaturalist](https://www.inaturalist.org) 和[维基共享资源](https://commons.wikimedia.org)上的照片，包括大都会艺术博物馆等公开的藏品照，每张的原图地址在 `lib/cutouts/SOURCES.md` | CC0 1.0 或公有领域，不用署名 | 抠图、调亮度、缩小；抠图用的是 [IS-Net](https://github.com/xuebinqin/DIS)，只在制作时用，没有放进项目 |
| 实景照片 | `lib/places/`、`lib/places.js` | [维基共享资源](https://commons.wikimedia.org)，每张的原图地址在 `lib/places/SOURCES.md` | CC0 1.0 或公有领域，不用署名 | 抠天空、调亮度、缩小、拼接 |

## 示例视频里的歌

`docs/feel.mp4` 用的是 Cortéz 的 [Feel (Stripped)](https://www.jamendo.com/track/1481500/feel-stripped)，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)，截取了 26 秒，配上了画面，开头结尾加了淡入淡出。

## 字体

英文字体都只保留了常用拉丁字符。协议要求：裁剪过的字体不能再用作者保留的名字，所以有三款换了名字，字形没有改。

| 字体 | 项目里的名字 | 授权 |
|---|---|---|
| Bowlby One | LK Poster Heavy | SIL OFL 1.1（`bowlby-one.txt`） |
| Lilita One | LK Round Bold | SIL OFL 1.1（`lilita-one.txt`） |
| Abril Fatface | LK Retro Serif | SIL OFL 1.1（`abril-fatface.txt`） |
| Caveat Brush、Bebas Neue | 不变 | SIL OFL 1.1 |
| 思源黑体（Noto Sans SC）、思源宋体（Noto Serif SC）、站酷快乐体、马善政毛笔 | 不变 | SIL OFL 1.1 |

OFL 字体可以免费用在商业视频里，也可以随软件一起分发，但不能把字体文件单独拿去卖。

## 自己做的

代码、界面、图标、示例音乐都是这个项目原创的。

## 不包括在内

你放进来的歌曲、歌词、照片和视频，版权属于原作者。把它们做成视频公开发布，尤其是商用，要另外取得授权。
