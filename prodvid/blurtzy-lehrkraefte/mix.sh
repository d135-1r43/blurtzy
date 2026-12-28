#!/bin/bash
# Same track as the first film. scene.html changes scenes on its downbeats.
cd "$(dirname "$0")" && mkdir -p source && python3 sfx.py && node ~/.claude/skills/prodvid/scripts/mix.mjs picture.mp4 --out blurtzy-lehrkraefte.mp4 \
  --music ../../src/main/webui/public/music/podium-1.mp3 --fade-in 0.6 --fade-out 1.5 --music-vol 1.45 --audio "source/sfx.wav@0:1.3"
