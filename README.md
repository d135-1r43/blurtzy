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

Hosts create an account and keep as many private quizzes as they like. Players need no account, just the room code.
AI assistants can write and edit quizzes and read the results too, through [MCP](#ai-assistants-mcp).

After a game the host gets [results](#results) to learn from: what stands out, the least certain questions, and who got what right.

The app speaks English and German. It follows the browser's language until somebody picks one in the menu on the
start page, the join page or above the quiz list; the browser remembers that choice. Everyone in a room sees their own language.
Texts are in `src/main/webui/src/i18n/`, those of the sign-in pages in `keycloak/themes/blurtzy/login/messages/`.

**Installed before this existed?** Keycloak only reads the realm file once, so its sign-in pages stay English until you
run `docker compose exec -T keycloak bash -s < deploy/enable-languages.sh`. In development, use
`docker exec -i blurtzy-dev-keycloak-1 bash -s < deploy/enable-languages.sh`.

## Run it for development

Needs JDK 25+, Node and Docker.

```bash
./mvnw quarkus:dev
```

This also starts Postgres and Keycloak from `compose-devservices.yml`. Open <http://localhost:8080>, log in as
`dev` with the password `blurtzy-dev`, or register (any address works, no mail is sent). Phones must be on the same network; the lobby shows
this computer's LAN address. Host from `localhost`: the login only accepts that address in development.

The `dev` account always has a **Sample quiz** the results of two games and a concluded data processing agreement, from `src/main/resources/db/dev/`. If you delete
them, they are back after the next start; your edits to the quiz stay. If they are missing, your `.dev-db/` is older than this feature.

Development data lives in `.dev-db/`; delete that folder to start over. Keycloak's admin console is at
<http://localhost:8180/auth/admin> (admin / admin).

```bash
./mvnw test   # starts its own throwaway Postgres, needs no Keycloak
```

### Try it alone

In dev mode the host screen has a **Debug** menu (top right):

- **Add bots** fills the room with players that answer by themselves, up to 200 players in total.
- **Add a phone** opens a playable phone next to the host screen. Add several to be several players.

You can also open `/play/CODE?seat=2` in another tab; each `seat` value is a separate player.

| Setting | Meaning |
| --- | --- |
| `blurtzy.debug` | Shows the Debug menu. On in dev mode, off in production |
| `blurtzy.public-url` | Address shown in the lobby. `compose.yml` sets it from `PUBLIC_URL` |
| `blurtzy.get-ready-ms` | How long a question shows before answers open |

## Player names

Everyone sees the names on the big screen, so rude German and English ones are refused, including common disguises such as
`f.u.c.k` or `sh1t`. The words are in `src/main/resources/rude-words.txt`; its header explains the format. No list catches
everything: in the lobby the host can still remove a player. Account usernames are not checked, because only their owner sees them.

## Results

The podium links to the results, and `/results` lists all games of the account. Each quiz links to its own games. Everything is saved after every question, so a game
that ends early is kept too.

- **What stands out:** questions to teach again, common wrong answers, people who were sure but wrong, right but unsure, what is well
  understood, and who may need support. The exact limits are in `Report.java`.
- **Questions, least certain first.** Holding an answer raises the stake, which people mostly do when they feel sure. Certainty
  counts a right answer with a raised stake fully, one without half, and a wrong or missing one not at all.
  Late in a game a raised stake can also be a gamble.
- **Ranking** of everyone, with each of their answers.
- **CSV:** one file with a row per person, one with a row per answer. German ones use semicolons and decimal commas.

Results hold the names players typed in. They are deleted 12 months after the game (`Retention.java`, every night), or earlier by the
host; deleting the quiz does not delete its results.

## Deleting an account

A click on the username opens `/account`, where people can delete their account with all quizzes and results. Open rooms close.
Blurtzy removes the account in Keycloak through its admin API, for which the client `blurtzy` has the role `manage-users`. If Keycloak
refuses, nothing is deleted.

**Installed before this existed?** Keycloak only reads the realm file once. After the update, run
`docker compose exec -T keycloak bash -s < deploy/enable-account-deletion.sh`. In development, use
`docker exec -i blurtzy-dev-keycloak-1 bash -s < deploy/enable-account-deletion.sh`.

## Legal pages

`/impressum` and `/datenschutz` show the legal notice and privacy policy of blurtzy.com, in German and English. The texts are in
`src/main/webui/src/legal.ts`. They name its operator, so they and the links to them only appear on blurtzy.com and localhost.
**If you run your own public Blurtzy, you need your own:** change the texts and the host names there and in the login theme's `blob.js`.
Keep the privacy policy in step with what the app stores.

`/avv` is the data processing agreement (Art. 28 GDPR) for schools. Everyone can read it, and an account can conclude it for its
school; `agreement` in Postgres keeps who did and which version, and `OPERATOR_MAIL` gets a
[mail](https://quarkus.io/guides/mailer-reference) about it. `avv-clauses.json` holds the official clauses of Decision (EU)
2021/915, which must stay as they are. The annexes in `agreement.ts` describe this installation. Once a version is
released, don't change it, but add a new one.

## AI assistants (MCP)

Blurtzy is an MCP server at `/mcp` (Streamable HTTP). People add that address to their assistant and log in with their
Blurtzy account; the page `/assistants` in the app walks them through it.

| Tool | Does |
| --- | --- |
| `list_quizzes`, `get_quiz` | Read |
| `create_quiz`, `update_quiz`, `copy_quiz`, `delete_quiz` | Change whole quizzes |
| `add_questions`, `update_question`, `delete_question` | Change single questions |
| `list_results`, `get_result` | Read how games went: insights, figures per question, ranking |
| `get_question_answers` | Who answered what to one question |

Ask for example "How did my last Blurtzy game go, and what should I go over again?" The app has more examples on `/assistants` and
below every result.

- **Works with** Claude (web, desktop, Claude Code) and VS Code. Keycloak accepts assistants by the domain of their
  [client ID](https://www.keycloak.org/securing-apps/mcp-authz-server); the lists are under `clientProfiles` and
  `clientPolicies` in `keycloak/realm-blurtzy.json`. Keycloak can't read ChatGPT's client document yet.
- **Tokens** are issued for exactly `PUBLIC_URL/mcp` and are useless elsewhere.
- **Experimental:** the Keycloak features `cimd` and `resource-indicators` may change, so read Keycloak's release notes
  before updating it. The MCP extension for Quarkus 4 is still a beta.
- **Installed before this existed?** Keycloak only reads the realm file once. After the update, run
  `docker compose exec -T keycloak bash -s < deploy/enable-mcp.sh`. In development, use
  `docker exec -i blurtzy-dev-keycloak-1 bash -s < deploy/enable-mcp.sh`.

In development, only assistants on your own computer can connect, such as Claude Code:
`claude mcp add --transport http blurtzy http://localhost:8080/mcp`.

## Deploy

You need a server with Docker and a domain pointing at it, with ports 80 and 443 open.

```bash
git clone https://github.com/d135-1r43/blurtzy.git && cd blurtzy
cp .env.example .env          # set PUBLIC_URL and the secrets
docker compose up -d
```

That starts Caddy (automatic HTTPS), the app, Keycloak and Postgres. Only Caddy is reachable from outside.

- **Try it locally first:** set `PUBLIC_URL=http://localhost:8088` and `HTTP_PORT=8088`.
- **Mail:** without it, anyone can register with an address that isn't theirs, and nobody can reset a password. For a
  public site set `MAIL_ENABLED=true` and the `SMTP_*` values before the first start.
  People then enter only a username and address, and choose a password after opening the link in the mail.
- **Agreements:** set `OPERATOR_MAIL` to hear about new data processing agreements. It uses the same `SMTP_*` values.
- **Admin console:** only reachable from the server itself. Open a tunnel with
  `ssh -L 8180:localhost:8180 your-server`, then go to <http://localhost:8180/auth/admin>, user `admin`.
- **Later changes:** `PUBLIC_URL`, `OIDC_CLIENT_SECRET` and the mail settings are copied into Keycloak when it first
  starts. After that, change them in the admin console too.
- **Backup:** `docker compose exec postgres pg_dumpall -U postgres > backup.sql` contains all accounts, quizzes and results.
- **Version:** `BLURTZY_VERSION` in `.env` picks the image from `ghcr.io/d135-1r43/blurtzy` (amd64 and arm64).
- **Update:** `git pull && docker compose pull && docker compose up -d`. Running games end when the app restarts.
- **Behind Coolify:** `compose.coolify.yml` leaves HTTPS to Coolify's proxy; its header lists the settings it needs.
- **Your own build:** `docker build -t ghcr.io/d135-1r43/blurtzy:local .`, then `BLURTZY_VERSION=local`.

## Release

Frontend and backend ship in one image with one version, the one in `pom.xml`. Versions follow
[semver](https://semver.org).

```bash
./mvnw release:prepare -B                             # next version from pom.xml, e.g. 1.0.0
./mvnw release:prepare -B -DreleaseVersion=1.1.0 -DdevelopmentVersion=1.1.1-SNAPSHOT
```

This sets the version, tags `vX.Y.Z`, moves on to the next snapshot and pushes. The tag makes GitHub Actions publish the
image as `X.Y.Z`, `X.Y` and `X`, and create the GitHub release. Stop dev mode first, because this runs `clean`.

Every push to `main` publishes `latest`. Nothing is published unless the tests pass and the whole Compose stack
starts, registers two accounts, keeps their quizzes apart and deletes one (`.github/smoke/smoke.py`).

## How it's built

- **`com.blurtzy.game`** holds the live rooms. Each `Game` is an in-memory state machine:
  lobby → get ready → answering → reveal → scoreboard → podium. The server owns time and score, and
  right answers are not sent to anyone before the reveal. Only the big screen learns who picked what, and only then.
- **`com.blurtzy.quiz`** stores quizzes in Postgres; Flyway creates the tables.
- **`com.blurtzy.result`** stores played games with their own copy of the questions. `Report` works out all figures, so the
  dashboard, the CSV files and the AI assistants never disagree.
- **`com.blurtzy.account`** connects sign-in and data. Every user is their own tenant: `OwnerResolver` gives Hibernate
  the Keycloak user id, and Hibernate adds it to every quiz query. Resource code can't forget the check.
- **`com.blurtzy.mcp`** has the tools for AI assistants. They call the same code as the REST API, so the same rules apply.
- **Sign-in** runs on the server. Quarkus talks to Keycloak and keeps the tokens in an encrypted http-only cookie, so
  no JavaScript ever sees them.
- **`keycloak/`** has the realm and the login theme. Edit the theme in dev mode and reload the page to see it.
- **`src/main/webui`** is the React app, served by Quinoa.
- Sounds and music: [docs/SOUNDS.md](docs/SOUNDS.md).

| Endpoint | Purpose |
| --- | --- |
| `GET /api/auth/login`, `?prompt=create` | Sign in, or register |
| `GET /api/auth/logout` | Sign out of Blurtzy and Keycloak |
| `GET /api/me` | Who is signed in |
| `DELETE /api/me` | Delete the account with all quizzes and results |
| `GET/POST /api/agreement` | The account's data processing agreement |
| `GET/POST /api/quizzes`, `GET/PUT/DELETE /api/quizzes/{id}`, `POST /api/quizzes/{id}/copy` | The signed-in user's quizzes |
| `GET /api/results`, `GET/DELETE /api/results/{id}` | The games the signed-in user has hosted |
| `GET /api/results/{id}/ranking.csv`, `/answers.csv`, `?lang=de` | The same as CSV |
| `/mcp` | MCP server, needs an access token from Keycloak |
| `GET /.well-known/oauth-protected-resource/mcp` | Tells assistants where to sign in |
| `POST /api/games` | Open a room for one of your quizzes, returns its code and host key |
| `GET /api/games/{code}` | Does this room exist? |
| `WS /ws/{code}` | The game. Client sends `host`, `join`, `answer`, `next`, `kick` and, in debug mode, `bots`; server sends full snapshots |

## Good to know

- The editor saves while you type. If a quiz was changed in another tab, it says so instead of overwriting it.
- Editor shortcuts: Cmd/Ctrl+Enter starts the next question, Alt+Up/Down switches question, Alt+Shift+Up/Down moves
  it, Alt+1 to 4 marks an answer right. Enter walks through the fields.
- API calls without a session answer 499, which is how Quarkus tells JavaScript to sign in again.
- Rooms live in memory: a restart ends running games (their results so far are kept), and the app runs as a single instance.
- There is no rate limiting yet, apart from Keycloak's own protection against password guessing.

Guides: [Scheduler](https://quarkus.io/guides/scheduler),
[Keycloak Admin Client](https://quarkus.io/guides/security-keycloak-admin-client),
[WebSockets Next](https://quarkus.io/guides/websockets-next-reference),
[REST](https://quarkus.io/guides/rest),
[Panache](https://quarkus.io/guides/hibernate-orm-panache),
[OpenID Connect](https://quarkus.io/guides/security-oidc-code-flow-authentication),
[Hibernate multitenancy](https://quarkus.io/guides/hibernate-orm#multitenancy),
[MCP Server](https://docs.quarkiverse.io/quarkus-mcp-server/dev/index.html),
[Quinoa](https://docs.quarkiverse.io/quarkus-quinoa/dev/index.html)

## Licence

[MIT](LICENSE). The music and most sound effects were generated with [Suno](https://suno.com); check
Suno's terms before you reuse them outside this project.
