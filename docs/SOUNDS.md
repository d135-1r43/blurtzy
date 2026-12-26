# One-shot sounds

The effects are Suno one-shots, trimmed and levelled, in `src/main/webui/public/sfx/`. Only `wrong`
is synthesised in `src/main/webui/src/audio.ts`: Suno's take came out as a cheerful glockenspiel.
To replace a sound, put an MP3 or WAV in that folder and name it in `manifest.json`:

```json
{ "blurt-mega": "blurt-mega.mp3", "champion": "champion.wav" }
```

Anything not in the manifest falls back to a built-in synth sound.

## Where to get more

| Source | Best for | Note |
| --- | --- | --- |
| **Your own mouth** | the three blurts, pop, wrong | Lip raspberries into a phone suit this game better than any library. |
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
| `blurt-small` | tap answer | 0.3 s | short cheeky lip raspberry, dry, cartoon |
| `blurt-big` | medium hold | 0.5 s | fat wobbly lip raspberry with slime splat |
| `blurt-mega` | full hold | 1 s | enormous slobbery monster burp exploding into slime, deep sub thump |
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
