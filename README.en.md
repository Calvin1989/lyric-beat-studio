<div align="center">

<img src="docs/logo.svg" width="88" alt="Lyric Beat Studio">

# Lyric Beat Studio

**Drop in a song, paste the lyrics, and get a lyric video timed to every word.**

[![Try online](https://img.shields.io/badge/Try_it-online-ff6b35)](https://calvin1989.github.io/lyric-beat-studio/)
[![Stars](https://img.shields.io/github/stars/Calvin1989/lyric-beat-studio?color=f0a92e)](https://github.com/Calvin1989/lyric-beat-studio/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/Calvin1989/lyric-beat-studio?color=3a7bd5)](https://github.com/Calvin1989/lyric-beat-studio/commits/main)
![No upload](https://img.shields.io/badge/songs-never_uploaded-2ea44f)

[简体中文](README.md) | English

[Try it online](https://calvin1989.github.io/lyric-beat-studio/) · [Features](#features) · [Quick start](#quick-start) · [FAQ](#faq)

<img src="docs/workbench.gif" width="100%" alt="The full flow from adding a song to exporting">

<sub>The full flow, from adding a song to exporting. The wait for recognition is sped up.</sub>

</div>

The interface is in Chinese. Songs can be in English, Mandarin, or a mix of both.

## Features

**Timing**

- Finds when each word is sung, for English, Mandarin, and mixed songs
- Fix a line by tapping the space bar along with the song
- Edit the lyrics later and only the changed lines are timed again

**Visuals**

- 22 text presets, or mix your own from 24 entrances, 17 text looks and 15 layouts
- 13 backgrounds that move with the music, or your own photos, videos and fonts
- Chinese brush writing in real stroke order, vertical letters and seals
- Stronger choruses and 6 section transitions

**Output**

- 1080p MP4 in 16:9, 9:16, 3:4 and 1:1
- A guide showing roughly where Douyin and Xiaohongshu buttons cover the frame
- Subtitles only, if you prefer: SRT, ASS with word-by-word color, or LRC
- Black and green-screen backgrounds for compositing in a video editor

**Privacy**

- Songs and lyrics stay on your computer. No account needed.
- Download it and it works offline, with nothing to install

## Showcase

### Text effects

<img src="docs/effects.webp" width="100%" alt="Twelve animated text effects">

### Transitions

<img src="docs/cuts.webp" width="100%" alt="Six animated transitions">

### Four aspect ratios

<img src="docs/formats.webp" width="100%" alt="The same tool in 16:9, 9:16, 3:4 and 1:1">

## Quick start

**Online:** open the [web version](https://calvin1989.github.io/lyric-beat-studio/) and add a song.

**Offline:** [download the ZIP](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip), unzip it, and open `index.html` in desktop Chrome or Edge. There is no build step.

<img src="docs/steps.webp" width="100%" alt="Add a song, sync, pick a look, export">

If a line is off, click it, choose 跟着点, and press space on each word:

<img src="docs/tap.gif" width="100%" alt="Tapping space to re-sync one line">

## FAQ

**Why is the first run slow?** The web version downloads the speech models first, about 125 MB in total. It only fetches the languages your song needs.

**Does it work for other languages?** You can still make a video, but you time it yourself by tapping along.

**Can it write the lyrics for me?** No. Paste them in, or import an LRC or SRT file.

**Can I use the videos commercially?** The bundled fonts, models and visuals allow it. You need your own rights for the song, lyrics, photos and any font you import.

## Contributing

Report bugs and ideas in [Issues](https://github.com/Calvin1989/lyric-beat-studio/issues). The code is plain JavaScript with no framework and no build step. The [code guide](docs/code.md) is in Chinese.

## Credits

Bundled models, fonts and libraries are listed in [THIRD_PARTY.md](THIRD_PARTY.md), with license texts in `licenses/`. The song and lyrics in the screenshots are original.
