<div align="center">

<img src="icon.svg" width="72" alt="">

# Lyric Beat Studio

Add a song, paste the lyrics, and get a lyric video timed to every word.

[![Try it online](https://img.shields.io/badge/Try_it-online-555?labelColor=2347e0)](https://calvin1989.github.io/lyric-beat-studio/)
[![Stars](https://img.shields.io/github/stars/Calvin1989/lyric-beat-studio?label=Stars&color=555&labelColor=555)](https://github.com/Calvin1989/lyric-beat-studio/stargazers)

[简体中文](README.md) | English

</div>

<img src="docs/editor.webp" width="100%" alt="The editor: lyrics on the left, picture in the middle, the selected line on the right, timeline below">

It works out when each word is sung, applies a template, and exports a 1080p video. No lyrics? It can write them down by listening. English, Mandarin and a mix of both are timed automatically. Everything runs in your browser: no account, and the song is never uploaded. The interface is in Chinese.

## Three steps

**1. Add a song and its lyrics.** No lyrics at hand? Search for them by title, or let it listen and write a draft. Only posting the chorus? Select those seconds on the waveform.

**2. Pick a template.** Listening to the song takes a minute or two, so choose one meanwhile. The thumbnails show your own lyrics.

**3. Check and export.** Try another look with one click. Lines it was unsure about are listed for you. Fix them, then export. The full editor is one click away.

| Add a song | Watch the result | Export |
|---|---|---|
| <img src="docs/song.webp" alt="Song and lyrics: paste lyrics on the right, or let it listen and write them"> | <img src="docs/done.webp" alt="The finished video on the left, looks and sizes on the right"> | <img src="docs/export.webp" alt="Export: choose size and length, export several versions at once"> |

## No lyrics? It writes a draft

Works for originals, covers and songs you cannot find online. Characters it was unsure about are marked in orange; click one to pick the right one while the line plays.

<img src="docs/write.webp" width="100%" alt="Correcting a draft: the current line is open, with alternatives for an uncertain character">

## It notices missing lyrics

Left out a repeated chorus? Did an AI-made song sing more than its lyric sheet? It lists the seconds where someone is singing with no lyrics, and drafts the lines to add. Lines you already pasted are reused as you wrote them.

<img src="docs/miss.webp" width="100%" alt="Singing without lyrics: two suggested lines to listen to, edit and add">

## Ten templates

One click changes the fonts, backgrounds and motion of the whole song. You can also change a single section or line.

<img src="docs/templates.webp" width="100%" alt="The same line in ten templates: subtitles, scrolling lyrics, two-line karaoke, album cover, vinyl, sunset, love letter, ink, poster and neon">

## Tap space to fix a line

The song slows down and you press space on each word. It does not have to be exact.

<img src="docs/tap.gif" width="100%" alt="Opening a flagged line and pressing space to re-time it">

## What else it does

| | |
|---|---|
| **Edit lyrics** | Double-click to edit in place, choose where a line wraps, split or merge lines, replace a repeated typo everywhere. Untouched lines keep their timing |
| **Karaoke sweep** | In scrolling lyrics, two-line karaoke, album cover, vinyl and subtitles, color sweeps across each word as it is sung |
| **Hear the vocals** | Mute the backing track while you check timing |
| **Use your own material** | Photos, videos, fonts and a watermark. Photos are spread over the sections and change on the beat. Drag a cut on the timeline to move it to another beat, or press B while listening. Drag a photo in the preview to choose which part shows. Each section can be dimmed or blurred so the words stand out |
| **Style the chorus on its own** | A chorus, section or single line can have its own color, backing box, font and size |
| **Pictures that follow the words** | A train rolls by on "train", rain falls on "rain", and "falling" drops into place, in Chinese and English. 167 pictures in 5 styles, or use an emoji or your own image |
| **Album cover** | Reads the cover art in the song file and builds the background from its colors |
| **Chinese calligraphy** | Brush strokes in real stroke order, vertical letters and seals |
| **Four sizes** | 16:9, 9:16, 3:4 and 1:1. In 9:16, lines hidden by Douyin or Xiaohongshu buttons are found and moved in one click |
| **Several versions** | A full 16:9 video and a 9:16 chorus can share the same lyrics and timing. The same chorus can also come in several looks. Export them all in one click |
| **Swap the audio** | Change to an HD or instrumental track and keep the lyrics and timing |
| **Other formats** | Cover image, SRT, ASS, LRC, TTML and YRC subtitles, video with a transparent background |
| **Safe to experiment** | Saves as you work and keeps an older version every few minutes |

## Run it on your own computer

[Download the ZIP](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip), unzip it, and open `index.html` in Chrome or Edge. Nothing to install, and it works offline.

## FAQ

**Why is the first run slow?**
The web version downloads the speech models first, about 125 MB for both languages. It only fetches what your song needs, and after that it works offline.

**Does it work for other languages?**
You can make the video, but you time it yourself by tapping along.

**How good is the transcription?**
Most words are right when the singing is clear; expect more mistakes with loud backing tracks or mumbled vocals. That is why it takes you through the draft line by line, then times it again. Mandarin and English only.

**Where else can lyrics come from?**
Click 在网上找歌词 to search by title, paste them in, or import an LRC, SRT, YRC (NetEase) or TTML (Apple Music) file. A search sends only the title and artist you typed to lrclib.net.

**No sound on a phone?**
Export with the latest Chrome or Edge. Some browsers can only save Opus audio, which some phones cannot play. The export window warns you about this.

**Can I use the videos commercially?**
The bundled fonts, models and visuals allow it. You need your own rights for the song, lyrics, photos and any font you import.

## Contributing

Report bugs and ideas in [Issues](https://github.com/Calvin1989/lyric-beat-studio/issues). The code is plain JavaScript with no framework and no build step. The [code guide](docs/code.md) is in Chinese.

## Credits

Bundled models, fonts and libraries are listed in [THIRD_PARTY.md](THIRD_PARTY.md), with license texts in `licenses/`. The song and lyrics in the screenshots are original.
