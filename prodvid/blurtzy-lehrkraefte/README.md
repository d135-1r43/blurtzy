# Blurtzy für Lehrkräfte

"Sieh, was sitzt. Und was noch nicht." German, 56 seconds, 1920x1080, 30 fps. The renderings are not in git.

A calm film for teachers: nine scenes with half-second crossfades, no shaking, no strobing. It shows how holding an answer tells how
sure people are, and what the results page makes of that. The screens are redrawn from the app; all names and figures are sample data.

It uses the music, characters and helpers of [the first film](../blurtzy/README.md). `D` in `scene.html` and `sfx.py` are the downbeats
of `podium-1.mp3`; change the track and you must change both.

```bash
node ~/.claude/skills/prodvid/scripts/render.mjs scene.html --duration 56.4 --fps 30 --out picture.mp4
./mix.sh   # writes blurtzy-lehrkraefte.mp4
```
