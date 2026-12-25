<div align="center">

<img src="docs/logo.svg" width="72" alt="">

# Lyric Beat Studio

Drop in a song, paste the lyrics, and get a lyric video timed to every word.

[![Try it online](https://img.shields.io/badge/Try_it-online-555?labelColor=ff6b35)](https://calvin1989.github.io/lyric-beat-studio/)
[![Stars](https://img.shields.io/github/stars/Calvin1989/lyric-beat-studio?label=Stars&color=555&labelColor=555)](https://github.com/Calvin1989/lyric-beat-studio/stargazers)

[简体中文](README.md) | English

</div>

<img src="docs/hero.webp" width="100%" alt="The design step: a large preview, with text styles on the right">

Add a song, pick a template, and the video is ready to watch. Pick templates and backgrounds on the left, watch the picture in the middle, edit the selected line on the right, and adjust timing on the timeline below. Songs are processed on your own computer and never uploaded, and no account is needed. The interface is in Chinese.

## Features

- **Lyrics search**: no lyrics at hand? Search a public lyrics library by title and use what you find
- **Automatic timing** for every word, in English, Mandarin, or a mix of both
- **A checklist of lines to review**: missing or unsure timing, lines too short to read, and lines hidden by platform buttons are listed for you
- **Easy fixes**: tap the space bar along with a line. Double-click a line to fix a typo in place, or split and merge lines as you type. Edit the lyrics and the other lines keep their timing. Find and replace fixes a repeated typo in one go
- **Safe to experiment**: saves as you type and keeps an older version every few minutes, so you can always go back
- **Swap the audio**: replace the track with an HD or instrumental version and keep the lyrics and timing
- **Just one part**: only posting the chorus? Pick those seconds first. It is faster to process, there is less to check, and you can extend it to the full song later
- **Album cover**: reads the cover art inside the song file and builds the background from its colors
- **Vocals only**: mute the backing track while you check the timing
- **Nine templates**, with one suggested from the lyrics. Switch the whole song at once, or change a single line or section
- **Your own material**: photos, videos (starting from any second), fonts and a watermark
- **Chinese calligraphy** drawn in real stroke order, with vertical letters and seals
- **Four aspect ratios**: 16:9, 9:16, 3:4 and 1:1
- **Several versions of one song**: a full 16:9 video and a 9:16 chorus can share the same lyrics and timing
- **More than video**: export subtitles (SRT, ASS, LRC), video with a transparent background, or a cover image
- **Works offline** once the recognition model has been downloaded

## Templates

One line of lyrics in all nine templates: subtitles, scrolling lyrics, album cover, vinyl, sunset, love letter, ink, poster and neon.

<img src="docs/templates.webp" width="100%" alt="The same line in nine templates">

## Usage

Open the [web version](https://calvin1989.github.io/lyric-beat-studio/), or [download the ZIP](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip), unzip it, and open `index.html` in desktop Chrome or Edge.

1. Choose a song, paste the lyrics, and click 开始 (Start). For a short clip, choose 只做一段 (Just one part) first
2. Pick a template while it listens to the song
3. The workspace opens by itself. Check the flagged lines, pick a template and adjust the picture from the icons on the left, then click 导出 (Export) in the top right

| Pick one part | Pick a template | Review lyrics |
|---|---|---|
| <img src="docs/part.webp" alt="Choosing one part of the song on its waveform"> | <img src="docs/pick.webp" alt="Picking a template while the song is being processed"> | <img src="docs/proof.webp" alt="The lyrics step: edit a line in the list, confirm it on the right, adjust timing below"> |

To fix a line, select it and click 跟唱打点 (Tap along). The song slows down and you press space on each word.

<img src="docs/tap.gif" width="100%" alt="Pressing space to re-time one line">

## FAQ

**Why is the first run slow?** The web version downloads the speech models first, about 125 MB in total. It only fetches the languages your song needs.

**Does it work for other languages?** You can still make a video, but you time it yourself by tapping along.

**Can it write the lyrics for me?** It cannot transcribe, but after you add a song you can click 在网上找歌词 to search by title, paste lyrics in, or import an LRC or SRT file. A search sends only the title and artist you typed to lrclib.net, never the song.

**Can I use the videos commercially?** The bundled fonts, models and visuals allow it. You need your own rights for the song, lyrics, photos and any font you import.

## Contributing

Report bugs and ideas in [Issues](https://github.com/Calvin1989/lyric-beat-studio/issues). The code is plain JavaScript with no framework and no build step. The [code guide](docs/code.md) is in Chinese.

## Credits

Bundled models, fonts and libraries are listed in [THIRD_PARTY.md](THIRD_PARTY.md), with license texts in `licenses/`. The song and lyrics in the screenshots are original.
