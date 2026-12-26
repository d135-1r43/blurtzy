# Blurtzy

A live quiz party game. One big screen, everyone else on their phone, and a lot of goo.

**The twist:** you hold your answer in. Tap for a safe blurt, or keep holding to inflate it.

| | Right | Wrong |
| --- | --- | --- |
| Blurt (tap) | ×1 | nothing |
| Big blurt (0.5 s) | ×1.5 | −250 |
| Mega blurt (1.1 s) | ×2 | −500 |

A right answer is worth 400 to 1,000 points depending on speed. Streaks add a fizz bonus of 100 per
earlier right answer in a row, up to 500. The final question doubles everything. Scores never go below zero.

## Run it

Needs JDK 25+ and Node.

```bash
./mvnw quarkus:dev
```

Open <http://localhost:8080>, pick a quiz and let people scan the code. Phones must be on the same
network; the lobby shows this computer's LAN address. macOS may ask to allow incoming connections.

```bash
./mvnw package                                # tests, then one app including the frontend
java -jar target/quarkus-app/quarkus-run.jar  # http://localhost:8080
```

### Try it alone

In dev mode the host screen has a **Debug** menu (top right):

- **Add bots** fills the room with players that answer by themselves, up to 200 players in total.
- **Add a phone** opens a playable phone next to the host screen. Add several to be several players.

You can also open `/play/CODE?seat=2` in another tab; each `seat` value is a separate player.

| Setting | Meaning |
| --- | --- |
| `blurtzy.debug` | Shows the Debug menu. On in dev mode, off in production |
| `blurtzy.public-url` | Address shown in the lobby, for Docker or a proxy |
| `blurtzy.get-ready-ms` | How long a question shows before answers open |

## How it's built

- **`com.blurtzy.game`** holds the live rooms. Each `Game` is an in-memory state machine:
  lobby → get ready → answering → reveal → scoreboard → podium. The server owns time and score, and
  right answers are not sent to anyone before the reveal.
- **`com.blurtzy.quiz`** stores quizzes in an H2 file under `./data`.
- **`src/main/webui`** is the React app, served by Quinoa.
- Sounds and music: [docs/SOUNDS.md](docs/SOUNDS.md).

| Endpoint | Purpose |
| --- | --- |
| `GET/POST /api/quizzes`, `GET/PUT/DELETE /api/quizzes/{id}` | Quiz shelf and editor |
| `POST /api/games` | Open a room, returns its code and host key |
| `GET /api/games/{code}` | Does this room exist? |
| `WS /ws/{code}` | The game. Client sends `host`, `join`, `answer`, `next`, `kick` and, in debug mode, `bots`; server sends full snapshots |

## Good to know

- There are no accounts. Your browser keeps a secret that makes your quizzes yours; clearing site data
  loses access to them.
- Rooms live in memory: a restart ends running games, and the app runs as a single instance.
- Before putting it on the open internet, add rate limiting and HTTPS.

Guides: [WebSockets Next](https://quarkus.io/guides/websockets-next-reference),
[REST](https://quarkus.io/guides/rest),
[Panache](https://quarkus.io/guides/hibernate-orm-panache),
[Quinoa](https://docs.quarkiverse.io/quarkus-quinoa/dev/index.html)

## Licence

[MIT](LICENSE). The music and most sound effects were generated with [Suno](https://suno.com); check
Suno's terms before you reuse them outside this project.
