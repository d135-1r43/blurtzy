# Blurtzy promo video

"Hold it in. If you dare." 56 seconds, 1920x1080, 30 fps. The renderings are not in git.

| File | What |
| --- | --- |
| `scene.html` | The whole film, drawn on one canvas as a function of time |
| `sfx.py` | Places the game's sound effects on the beats |
| `mix.sh` | Lays music and effects under the picture |

Music is `podium-1.mp3` ("Champion of Goo") from the game. Its downbeats are the list `D` in both `scene.html` and
`sfx.py`: change the track and you must change both.

Rendering needs the `prodvid` skill for Claude Code in `~/.claude/skills/prodvid`. From this folder:

```bash
node ~/.claude/skills/prodvid/scripts/render.mjs scene.html --duration 56.4 --fps 30 --out picture.mp4   # about 2 minutes
./mix.sh                                                                                                 # writes blurtzy.mp4
```
