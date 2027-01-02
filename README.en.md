<div align="center">

<img src="icon.svg" width="72" alt="">

# Lyric Scrapbook

Add a song and get a photo-collage lyric video. Things you sing about appear in the picture, and words drop in one by one with the voice.

[![Try it online](https://img.shields.io/badge/Try_it-online-555?labelColor=2347e0)](https://calvin1989.github.io/lyric-beat-studio/)
[![Stars](https://img.shields.io/github/stars/Calvin1989/lyric-beat-studio?label=Stars&color=555&labelColor=555)](https://github.com/Calvin1989/lyric-beat-studio/stargazers)

[简体中文](README.md) | English

</div>

<img src="docs/demo.webp" width="100%" alt="A finished video: a lion walks in when it is sung, words drop in one by one and the camera keeps moving">

Below is a whole song. It is one connected picture: a single sky turns from night to morning, hills overlap, the ground never breaks, and the camera rises above the clouds or dives to the reef when the lyrics do. There are no cuts. At the end the camera pulls back to show everything it passed.

<img src="docs/road.webp" width="100%" alt="One song as one long picture: savanna at night, fields, a beach, a city, tulips, snow and a reef, with one sky changing along the way">

Before it starts, it reads the lyrics and decides where this song should go, what to bring, which colors to use and how to write the words. A love song and a rap track do not come out looking the same.

It comes with 54 real locations and 423 cut-out photos of 191 things, and works out when each word is sung. Everything runs in your browser: no account, and the song is never uploaded. The interface is in Chinese.

## Three steps

**1. Add a song and its lyrics.** No lyrics at hand? Search for them by title, or let it listen and write a draft. For a long song it starts with the loudest half minute, usually the chorus. Paste the full lyrics anyway: it works out which lines are sung there. One click makes the whole song.

**2. Pick a style.** Listening to the song takes a minute or two. Meanwhile, look at the style it recommends. The thumbnails show your own lyrics, and move when you point at them.

**3. Check and export.** Not happy? Reshuffle the whole picture, or change the photo or place of a single line. Lines it was unsure about are listed for you. Fix them, then export in 1080p.

| Add a song | Watch the result | Export |
|---|---|---|
| <img src="docs/song.webp" alt="Song and lyrics: paste lyrics on the right, or let it listen and write them"> | <img src="docs/done.webp" alt="The finished video on the left, styles and sizes on the right"> | <img src="docs/export.webp" alt="Export: choose size and length, export several versions at once"> |

## Every song looks different

Fourteen styles, recommended from the lyrics: road trip, seaside, city at night, garden, fairy-tale forest, snow, old China, dream, pop wall, photo album, heartbreak, circus, everyday life and street press.

<img src="docs/styles.webp" width="100%" alt="Thumbnails of the fourteen styles">

Each style has its own places, objects, colors and lettering, plus one object that follows the whole song, such as a hot-air balloon or a butterfly. It does not illustrate every word: things you sing about appear, and the rest is chosen to fit the mood.

Some styles travel, like the picture above. Others are one big wall with a cell for each line. The camera moves in and out, and goes back to the same spot when the chorus returns:

<img src="docs/mural.webp" width="100%" alt="A sad song as a wall: old wallpaper with roses, a lock, a mask and two hands">

Two songs in the same style still look different. Every style has several sets of colors, fonts and skies, the walls come in six kinds each, and the lyrics decide which ones a song gets. The paper behind each line keeps changing too. Here is one line in one style, six ways:

<img src="docs/same.webp" width="100%" alt="The street press style in six looks: gray brick, newspaper, red plaster, red brick, yellow stripes and kraft paper">

Words and pictures play together: sunglasses become the oo in look, a rose the o in love, a pistol fires the words out, broken words split in half, and lines wrap around a record or land on the globe.

<img src="docs/play.webp" width="100%" alt="Sunglasses as the oo in look, a pistol firing words, a globe with a word on it, a sword as the i in knife, a rose as the o in love">

When a key word is sung, a marker draws on the picture: a circle around the subject, a line under the words, a star in the corner. Cutouts come in different ways too. They pop, slide, swing or unfold.

Colors can be changed separately: pop, retro, newspaper, late night, cream, ink and velvet. By default words drop in one by one as they are sung until the line is complete, with key words cut from the material of the thing itself: fur for a lion, petals for a rose. They can also be written on signs, ribbons and envelopes, sit at the bottom as subtitles, or run as two-line karaoke, over the same picture.

<img src="docs/word.webp" width="100%" alt="Words drop in one by one as they are sung and stay until the line is complete">

## Put yourself in it

Add photos of yourself, your friends or your cat. It cuts out the subject and puts it in the picture as a sticker. Your own landscape or video can be one of the places too. Photos stay on your computer.

All bundled photos are CC0 or public domain, free for commercial use. Click any photo in the picture to replace it. You can also change the place and the lettering of any line, or swap any letter for a photo.

<img src="docs/editor.webp" width="100%" alt="The editor: lyrics with the photo used on each line, picture in the middle, text, timing, photo and place of the line on the right, timeline below">

## On time, word by word

English, Mandarin and a mix of both are timed automatically.

- **No lyrics:** it listens and writes a draft. Words it was unsure about are orange; click one to pick the right one.
- **Missing lyrics:** left out a repeated chorus? It lists the seconds where someone is singing with no lyrics, and drafts the lines to add.
- **A line is off:** tap space along with the song. It does not have to be exact.

<img src="docs/tap.webp" width="100%" alt="Opening a flagged line and pressing space to re-time it">

## What else it does

| | |
|---|---|
| **Four sizes** | 16:9, 9:16, 3:4 and 1:1, each laid out again rather than cropped |
| **Several versions** | A full 16:9 video and a 9:16 chorus can share the same lyrics and timing, each with its own style. Export them all in one click |
| **Swap the audio** | Change to an HD or instrumental track and keep the lyrics and timing |
| **Lyrics and subtitles** | LRC, SRT and TTML, with or without word timing |
| **Pictures** | Save the whole song as one large image, or pick a frame as a cover |
| **Safe to experiment** | Saves as you work and keeps an older version every few minutes |

## Run it on your own computer

[Download the ZIP](https://github.com/Calvin1989/lyric-beat-studio/archive/refs/heads/main.zip), unzip it, and open `index.html` in Chrome or Edge. Nothing to install, and it works offline.

## FAQ

**Why is the first run slow?**
The web version downloads the speech models first, about 125 MB for both languages. It only fetches what your song needs. Cutting out your own photos for the first time adds about 11 MB. After that it works offline.

**What if there is no photo for a word?**
It uses something close. Failing that, it picks something that fits the mood of the line and the style. Click the line to search for another photo or use your own.

**Does it work for other languages?**
You can make the video, but you time it yourself by tapping along.

**How good is the transcription?**
Most words are right when the singing is clear; expect more mistakes with loud backing tracks or mumbled vocals. That is why it takes you through the draft line by line, then times it again. Mandarin and English only.

**No sound on a phone?**
Export with the latest Chrome or Edge. Some browsers can only save Opus audio, which some phones cannot play. The export window warns you about this.

**Can I use the videos commercially?**
The bundled photos, fonts and models allow it. You need your own rights for the song, lyrics, and any photos you add.

**Was this called Lyric Beat Studio?**
Same tool. Old projects still open with their lyrics, timing and sections; the picture is rebuilt in the new way.

## Contributing

Report bugs and ideas in [Issues](https://github.com/Calvin1989/lyric-beat-studio/issues). The code is plain JavaScript with no framework and no build step. The [code guide](docs/code.md) is in Chinese.

## Credits

Bundled photos, models, fonts and libraries are listed in [THIRD_PARTY.md](THIRD_PARTY.md), with license texts in `licenses/`. The song and lyrics in the screenshots are original.
