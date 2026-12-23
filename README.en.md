<div align="center">

<img src="docs/logo.svg" width="72" alt="">

# Lyric Beat Studio

Drop in a song, paste the lyrics, and get a lyric video timed to every word.

[![Try it online](https://img.shields.io/badge/Try_it-online-555?labelColor=ff6b35)](https://calvin1989.github.io/lyric-beat-studio/)
[![Stars](https://img.shields.io/github/stars/Calvin1989/lyric-beat-studio?label=Stars&color=555&labelColor=555)](https://github.com/Calvin1989/lyric-beat-studio/stargazers)

[简体中文](README.md) | English

</div>

<img src="docs/hero.webp" width="100%" alt="The workspace: templates on the left, preview in the middle, song sections below">

Songs and lyrics are processed on your own computer. Nothing is uploaded and no account is needed. The interface is in Chinese.

## Features

- **Automatic timing** for every word, in English, Mandarin, or a mix of both
- **Easy fixes**: tap the space bar along with a line. Edit the lyrics and the other lines keep their timing
- **Vocals only**: mute the backing track while you check the timing
- **Eight templates** that change fonts, background and animation together. You can still adjust any section or line
- **Your own material**: photos, videos, fonts and a watermark
- **Chinese calligraphy** drawn in real stroke order, with vertical letters and seals
- **Four aspect ratios**: 16:9, 9:16, 3:4 and 1:1
- **More than video**: export subtitles (SRT, ASS, LRC), video with a transparent background, or a cover image
- **Works offline** once the recognition model has been downloaded

## Templates

One line of lyrics in all eight templates: subtitles, scrolling lyrics, vinyl, sunset, love letter, ink, poster and neon.

<img src="docs/templates.webp" width="100%" alt="The same line in eight templates">

## Usage

Open the [web version](https://calvin1989.github.io/lyric-beat-studio/), or [download the ZIP](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip), unzip it, and open `index.html` in desktop Chrome or Edge.

1. Choose a song, paste the lyrics, and click 开始 (Start)
2. In 校对歌词 (Lyrics), listen through and fix any line that is off
3. In 设计画面 (Design), pick a template, then click 导出 (Export) in the top right

| Lyrics | Export |
|---|---|
| <img src="docs/proof.webp" alt="Checking the lyrics"> | <img src="docs/export.webp" alt="Exporting from one line to another"> |

To fix a line, click 跟着点. The song slows down and you press space on each word.

<img src="docs/tap.gif" width="100%" alt="Pressing space to re-time one line">

## FAQ

**Why is the first run slow?** The web version downloads the speech models first, about 125 MB in total. It only fetches the languages your song needs.

**Does it work for other languages?** You can still make a video, but you time it yourself by tapping along.

**Can it write the lyrics for me?** No. Paste them in, or import an LRC or SRT file.

**Can I use the videos commercially?** The bundled fonts, models and visuals allow it. You need your own rights for the song, lyrics, photos and any font you import.

## Contributing

Report bugs and ideas in [Issues](https://github.com/Calvin1989/lyric-beat-studio/issues). The code is plain JavaScript with no framework and no build step. The [code guide](docs/code.md) is in Chinese.

## Credits

Bundled models, fonts and libraries are listed in [THIRD_PARTY.md](THIRD_PARTY.md), with license texts in `licenses/`. The song and lyrics in the screenshots are original.
