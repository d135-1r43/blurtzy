# One-shot sounds

The effects are Suno one-shots, trimmed and levelled, in `src/main/webui/public/sfx/`. `wrong` and
the three blurts are synthesised in `src/main/webui/src/audio.ts`: Suno's `wrong` came out as a cheerful
glockenspiel, and its blurts sounded like farts. Those blurt files are still there, for the promo video only.
To replace a sound, put an MP3 or WAV in that folder and name it in `manifest.json`:

```json
{ "pop": "pop.mp3", "champion": "champion.wav" }
```

Anything not in the manifest falls back to a built-in synth sound.

## Where to get more

| Source | Best for | Note |
| --- | --- | --- |
| **Your own mouth** | pop, wrong | Record close to a phone. |
| **Suno Sounds** | everything else | One-shot mode, two variants per prompt. 1 credit each when checked in December 2026. |
| **ElevenLabs Sound Effects** | very specific foley | Text to sound, good at cartoon noises. |
| **Kenney.nl** | pops, clicks, UI | Free game audio packs, CC0. |
| **Freesound.org** | raw squelches and balloons | Filter by the CC0 licence; other licences need credit or forbid commercial use. |
| **jsfxr / ChipTone** | tick, streak, pop | Free retro generators in the browser. |

Check the licence of each file before you publish the game.

## The list

| Name | When | Length | Prompt |
| --- | --- | --- | --- |
| `pop` | buttons, changing your creature | 0.1 s | single tiny wet bubble pop, dry, close |
| `join` | a player lands in the lobby | 0.4 s | rubbery blob drops into jelly, springy boing, cute |
| `leave` | a player leaves or is removed | 0.4 s | small balloon deflates and slurps down a drain |
| `blurt-small` | tap answer | 0.3 s | small goo bubble pops, round and wet, no raspberry |
| `blurt-big` | medium hold | 0.5 s | fat goo bubble bursts with a splash and a few droplets, no raspberry |
| `blurt-mega` | full hold | 1 s | huge goo bubble bursts, deep thump, droplets raining down, no raspberry or burp |
| `ready` | question appears | 3.5 s | three rubber plunger plops counting down, then a bright boing on the fourth beat |
| `tick` | each of the last 5 seconds | 0.1 s | single tight wooden tock with a water drop |
| `times-up` | answers close | 0.8 s | squeaky balloon released, ends in a splat |
| `right` | player was right | 0.7 s | joyful xylophone run up with a sparkling bubble burst |
| `wrong` | player was wrong | 0.8 s | sad wobbly tuba slide into a wet flop |
| `fizz` | streak of 2 or more | 0.6 s | shaken soda can fizzing upward, excited |
| `scores` | scoreboard slides in | 0.5 s | fast gooey whoosh with a rubber snap |
| `drumroll` | podium builds | 3.4 s | silly drumroll on plastic buckets, rising |
| `champion` | winner revealed, at 3.5 s | 2 s | confetti cannon, party horns and a tiny crowd of cheering gremlins |

Leave out reverb and ask for "dry, no music": the soundtrack plays underneath. The rising squeak
while holding an answer stays synthesised, because its pitch follows your finger.

## Soundtrack

Made for Blurtzy with Suno, two takes per theme, in `src/main/webui/public/music/`. The game
crossfades from one take to the other.

| Files | Title | Plays during |
| --- | --- | --- |
| `lobby-1/2.mp3` | Goo Lagoon Lobby | lobby |
| `question-1/2.mp3` | Pressure Cooker | questions |
| `scores-1/2.mp3` | Score Splash | reveal and scoreboard |
| `podium-1/2.mp3` | Champion of Goo | podium |
