#!/bin/bash
# Music starts at film second 0; scene.html cuts on the same downbeats.
cd "$(dirname "$0")" && mkdir -p source && python3 sfx.py && node ~/.claude/skills/prodvid/scripts/mix.mjs picture.mp4 --out blurtzy.mp4 \
  --music ../../src/main/webui/public/music/podium-1.mp3 --fade-in 0.01 --fade-out 0.3 --music-vol 1.5 --audio "source/sfx.wav@0:1.15"
