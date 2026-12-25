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
| 汉字笔顺 | `lib/strokes.js` | [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data)，来自 [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) 和文鼎楷体 | Arphic Public License（`ARPHICPL.TXT`） | 取整坐标、压缩重排，字形没有重画 |
| 小图案 | `lib/pictures.js` | [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) 平面版，© Microsoft，经 [Iconify](https://github.com/iconify/icon-sets) 整理 | MIT（`fluent-emoji.txt`） | 挑了 167 个，坐标取到两位小数，三个太黑的换了颜色，咖啡杯是自己画的；跟配色、贴纸、线稿、套色的样子由程序现画 |

## 字体

英文字体都只保留了常用拉丁字符。协议要求：裁剪过的字体不能再用作者保留的名字，所以有四款换了名字，字形没有改。

| 字体 | 项目里的名字 | 授权 |
|---|---|---|
| Bowlby One | LK Poster Heavy | SIL OFL 1.1（`bowlby-one.txt`） |
| Lilita One | LK Round Bold | SIL OFL 1.1（`lilita-one.txt`） |
| Abril Fatface | LK Retro Serif | SIL OFL 1.1（`abril-fatface.txt`） |
| Playfair Display | LK Classic Serif | SIL OFL 1.1（`playfair-display.txt`） |
| Caveat Brush、DM Serif Display、Fredoka、Bebas Neue、Pacifico | 不变 | SIL OFL 1.1 |
| Special Elite | 不变 | Apache 2.0（`special-elite.txt`） |
| 思源黑体（Noto Sans SC）、思源宋体（Noto Serif SC）、站酷快乐体、马善政毛笔 | 不变 | SIL OFL 1.1 |

OFL 字体可以免费用在商业视频里，也可以随软件一起分发，但不能把字体文件单独拿去卖。

## 自己做的

代码、界面、图标、全部背景和动画、示例音乐都是这个项目原创的，没有用素材库。

## 不包括在内

你放进来的歌曲、歌词、照片和视频，版权属于原作者。把它们做成视频公开发布，尤其是商用，要另外取得授权。
