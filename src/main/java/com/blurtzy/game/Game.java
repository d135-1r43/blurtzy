package com.blurtzy.game;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

import org.jboss.logging.Logger;

import com.blurtzy.quiz.Question;
import com.blurtzy.result.ResultStore.Played;

import io.quarkus.websockets.next.WebSocketConnection;

/**
 * One running room. Every change happens under this object's monitor, and clients always get a full
 * snapshot of what they may see, so a reconnecting phone needs no special handling.
 */
public class Game {

    static final int MAX_PLAYERS = 200;
    private static final int MAX_NAME = 14;
    private static final List<String> BOT_NAMES = List.of("Glorb", "Mumbles", "Sir Drip", "Wubba", "Noodle", "Fizzgig",
            "Blobert", "Squelch", "Pudding", "Zonk", "Dribble", "Gloopy", "Bonk", "Mossy", "Jellyton", "Snorf");
    private static final Logger LOG = Logger.getLogger(Game.class);

    final String code;
    final String hostKey = UUID.randomUUID().toString();
    private final UUID resultId = UUID.randomUUID();
    private final String owner;
    private final Long quizId;
    private final String title;
    private final List<Question> questions;
    private final Consumer<Played> recorder;
    private Instant startedAt;
    private final long getReadyMs;
    private final boolean debug;
    private final ScheduledExecutorService timer;

    private final Map<String, Player> players = new LinkedHashMap<>();
    private WebSocketConnection host;
    private Phase phase = Phase.LOBBY;
    private int index = -1;
    private long phaseEndsAt;
    private long phaseMs;
    /** Bumped on every phase change so that a stale timer can't fire into the next phase. */
    private int epoch;
    private boolean ended;
    private long lastActivity = System.nanoTime();

    /** @param recorder gets the whole game so far after every question; must not block */
    Game(String code, String owner, Long quizId, String title, List<Question> questions, long getReadyMs, boolean debug,
            ScheduledExecutorService timer, Consumer<Played> recorder) {
        this.code = code;
        this.owner = owner;
        this.quizId = quizId;
        this.recorder = recorder;
        this.title = title;
        this.questions = List.copyOf(questions);
        this.getReadyMs = getReadyMs;
        this.debug = debug;
        this.timer = timer;
    }

    synchronized boolean idleFor(long nanos) {
        return System.nanoTime() - lastActivity > nanos;
    }

    /** Stops the game for good and sends everyone out. It stores nothing from then on. */
    synchronized boolean endIfOwnedBy(String someone) {
        if (!owner.equals(someone)) {
            return false;
        }
        ended = true;
        epoch++;
        if (host != null) {
            error(host, "no-room", "This room is closed.");
        }
        players.values().stream().filter(p -> p.connection != null).forEach(p -> error(p.connection, "no-room", "This room is closed."));
        return true;
    }

    // ---- messages ----

    synchronized void handle(WebSocketConnection from, ClientMessage m) {
        if (ended || m == null || m.t() == null) {
            return;
        }
        lastActivity = System.nanoTime();
        switch (m.t()) {
            case "host" -> attachHost(from, m.key());
            case "join" -> join(from, m);
            case "answer" -> answer(from, m);
            case "next" -> {
                if (isHost(from)) {
                    next();
                }
            }
            case "kick" -> {
                if (isHost(from)) {
                    kick(m.id());
                }
            }
            case "bots" -> {
                if (debug && isHost(from)) {
                    bots(m.count() == null ? 0 : m.count());
                }
            }
            default -> {
                // Unknown messages are ignored so old and new clients can coexist.
            }
        }
    }

    synchronized void closed(WebSocketConnection connection) {
        if (ended) {
            return;
        }
        if (isHost(connection)) {
            host = null;
            return;
        }
        Player p = playerOf(connection);
        if (p != null) {
            p.connection = null;
            sendHost();
            revealIfEveryoneAnswered();
        }
    }

    private void attachHost(WebSocketConnection from, String key) {
        if (!hostKey.equals(key)) {
            error(from, "not-host", "This room belongs to another screen.");
            return;
        }
        host = from;
        sendHost();
    }

    private void join(WebSocketConnection from, ClientMessage m) {
        if (isHost(from) || playerOf(from) != null) {
            return;
        }
        if (m.token() != null) {
            for (Player p : players.values()) {
                if (p.token.equals(m.token())) {
                    p.connection = from;
                    sendPlayer(p);
                    sendHost();
                    return;
                }
            }
        }
        if (m.name() == null) {
            error(from, "need-name", "Pick a name to jump in.");
            return;
        }
        String name = m.name().replaceAll("\\p{C}", "").strip();
        if (name.isEmpty() || name.length() > MAX_NAME) {
            error(from, "bad-name", "Names need 1 to " + MAX_NAME + " characters.");
        } else if (NameFilter.isRude(name)) {
            error(from, "rude-name", "That name won't do. Pick a friendlier one.");
        } else if (phase == Phase.PODIUM) {
            error(from, "over", "This game just finished. Ask the host for a new room.");
        } else if (players.size() >= MAX_PLAYERS) {
            error(from, "full", "This room is full.");
        } else if (players.values().stream().anyMatch(p -> p.name.equalsIgnoreCase(name))) {
            error(from, "name-taken", "Someone already goes by " + name + ". Try another name.");
        } else {
            Player p = new Player(UUID.randomUUID().toString(), UUID.randomUUID().toString(), name,
                    Look.sane(m.look()), false, from);
            players.put(p.id, p);
            rank();
            p.previousRank = p.rank;
            sendPlayer(p);
            sendHost();
        }
    }

    private void kick(String id) {
        Player p = id == null ? null : players.remove(id);
        if (p == null) {
            return;
        }
        if (p.connection != null) {
            error(p.connection, "kicked", "The host popped you out of the room.");
            p.connection = null;
        }
        rank();
        sendHost();
        revealIfEveryoneAnswered();
    }

    private void answer(WebSocketConnection from, ClientMessage m) {
        Player p = playerOf(from);
        // The question index guards against an answer that arrives one round late.
        if (p == null || phase != Phase.ANSWERING || p.choice != null || m.choice() == null
                || m.question() == null || m.question() != index
                || m.choice() < 0 || m.choice() >= current().answers().size()) {
            return;
        }
        lockIn(p, m.choice(), m.power() == null ? 0 : m.power());
    }

    private void lockIn(Player p, int choice, int power) {
        p.choice = choice;
        p.power = Math.clamp(power, 0, Scoring.MAX_POWER);
        p.speed = (double) remainingMs() / phaseMs;
        sendPlayer(p);
        sendHost();
        revealIfEveryoneAnswered();
    }

    // ---- debug bots ----

    /** Adds that many bots; zero or less removes them all. */
    private void bots(int count) {
        if (count <= 0) {
            players.values().removeIf(p -> p.bot);
        }
        for (int i = 0; i < count && players.size() < MAX_PLAYERS; i++) {
            var random = ThreadLocalRandom.current();
            Player p = new Player(UUID.randomUUID().toString(), UUID.randomUUID().toString(), botName(),
                    new Look(random.nextInt(6), random.nextInt(8), random.nextInt(6)), true, null);
            players.put(p.id, p);
            if (phase == Phase.ANSWERING) {
                letBotAnswer(p);
            }
        }
        rank();
        sendHost();
        revealIfEveryoneAnswered();
    }

    private String botName() {
        for (int i = 0;; i++) {
            String base = BOT_NAMES.get(i % BOT_NAMES.size());
            String name = i < BOT_NAMES.size() ? base : base + " " + (i / BOT_NAMES.size() + 1);
            if (players.values().stream().noneMatch(p -> p.name.equalsIgnoreCase(name))) {
                return name;
            }
        }
    }

    /** Bots take up to 60% of the time and are right a bit more often than not. */
    private void letBotAnswer(Player p) {
        var random = ThreadLocalRandom.current();
        Question q = current();
        int choice = random.nextInt(100) < 55 ? q.correct().get(random.nextInt(q.correct().size()))
                : random.nextInt(q.answers().size());
        int power = random.nextInt(Scoring.MAX_POWER + 1);
        int mine = epoch;
        long delay = random.nextLong(Math.min(700, phaseMs / 10), phaseMs * 6 / 10);
        timer.schedule(() -> {
            synchronized (this) {
                if (epoch == mine && p.choice == null && players.containsKey(p.id)) {
                    lockIn(p, choice, power);
                }
            }
        }, delay, TimeUnit.MILLISECONDS);
    }

    // ---- phases ----

    /** The host's one button: start, skip the wait, or move on. */
    private void next() {
        switch (phase) {
            case LOBBY -> {
                if (!players.isEmpty()) {
                    startQuestion();
                }
            }
            case GET_READY -> openAnswers();
            case ANSWERING -> reveal();
            case REVEAL -> enter(isLast() ? Phase.PODIUM : Phase.SCOREBOARD, 0, null);
            case SCOREBOARD -> startQuestion();
            case PODIUM -> {
            }
        }
    }

    private void startQuestion() {
        if (startedAt == null) {
            startedAt = Instant.now();
        }
        index++;
        players.values().forEach(Player::clearRound);
        enter(Phase.GET_READY, getReadyMs, this::openAnswers);
    }

    private void openAnswers() {
        enter(Phase.ANSWERING, current().seconds() * 1000L, this::reveal);
        players.values().stream().filter(p -> p.bot).forEach(this::letBotAnswer);
    }

    private void reveal() {
        for (Player p : players.values()) {
            p.previousRank = p.rank;
            p.right = p.choice != null && current().correct().contains(p.choice);
            if (p.choice != null) {
                int before = p.score;
                p.score = Math.max(0, before + Scoring.gain(p.right, p.speed, p.power, p.streak, isLast()));
                p.gain = p.score - before;
            }
            p.streak = p.right ? p.streak + 1 : 0;
            p.remember(index, phaseMs);
        }
        rank();
        record();
        enter(Phase.REVEAL, 0, null);
    }

    /** After every question, so that a game the host stops early is kept too. */
    private void record() {
        recorder.accept(new Played(resultId, owner, quizId, title, startedAt, questions.size(), questions.subList(0, index + 1),
                players.values().stream().map(Player::participant).toList()));
    }

    private void revealIfEveryoneAnswered() {
        if (phase == Phase.ANSWERING
                && players.values().stream().anyMatch(p -> p.choice != null)
                && players.values().stream().filter(Player::connected).allMatch(p -> p.choice != null)) {
            reveal();
        }
    }

    private void enter(Phase nextPhase, long durationMs, Runnable then) {
        phase = nextPhase;
        phaseMs = durationMs;
        phaseEndsAt = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(durationMs);
        int mine = ++epoch;
        if (then != null) {
            timer.schedule(() -> {
                synchronized (this) {
                    if (epoch == mine) {
                        then.run();
                    }
                }
            }, durationMs, TimeUnit.MILLISECONDS);
        }
        sendHost();
        players.values().forEach(this::sendPlayer);
    }

    // ---- helpers ----

    private Question current() {
        return questions.get(index);
    }

    private boolean isLast() {
        return index == questions.size() - 1;
    }

    private long remainingMs() {
        return Math.max(0, TimeUnit.NANOSECONDS.toMillis(phaseEndsAt - System.nanoTime()));
    }

    private boolean isHost(WebSocketConnection c) {
        return host != null && host.id().equals(c.id());
    }

    private Player playerOf(WebSocketConnection c) {
        for (Player p : players.values()) {
            if (p.connection != null && p.connection.id().equals(c.id())) {
                return p;
            }
        }
        return null;
    }

    private List<Player> ranked() {
        List<Player> sorted = new ArrayList<>(players.values());
        sorted.sort(Comparator.comparingInt((Player p) -> -p.score));
        return sorted;
    }

    /** Equal scores share a rank. */
    private void rank() {
        int position = 0;
        int rank = 0;
        int last = -1;
        for (Player p : ranked()) {
            position++;
            if (p.score != last) {
                rank = position;
                last = p.score;
            }
            p.rank = rank;
        }
    }

    // ---- snapshots ----

    private Map<String, Object> common() {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("t", "state");
        s.put("code", code);
        s.put("title", title);
        s.put("phase", phase);
        s.put("remainingMs", remainingMs());
        s.put("totalMs", phaseMs);
        s.put("index", index);
        s.put("total", questions.size());
        s.put("doublePoints", index >= 0 && isLast());
        s.put("playerCount", players.size());
        if (index >= 0) {
            Question q = current();
            Map<String, Object> view = new LinkedHashMap<>();
            view.put("text", q.text());
            if (phase != Phase.GET_READY) {
                view.put("answers", q.answers());
            }
            // Right answers leave the server only once nobody can answer any more.
            if (phase == Phase.REVEAL || phase == Phase.SCOREBOARD || phase == Phase.PODIUM) {
                view.put("correct", q.correct());
                view.put("fact", q.fact());
            }
            s.put("question", view);
        }
        return s;
    }

    private void sendHost() {
        if (host == null) {
            return;
        }
        Map<String, Object> s = common();
        s.put("role", "host");
        s.put("debug", debug);
        if (phase == Phase.PODIUM) {
            s.put("resultId", resultId);
        }
        s.put("players", ranked().stream().map(p -> {
            Map<String, Object> v = publicView(p);
            // Who picked what stays secret until the reveal.
            if (phase == Phase.REVEAL) {
                v.put("choice", p.choice);
            }
            return v;
        }).toList());
        s.put("answered", players.values().stream().filter(p -> p.choice != null).count());
        if (phase == Phase.REVEAL) {
            int[] counts = new int[current().answers().size()];
            players.values().stream().filter(p -> p.choice != null).forEach(p -> counts[p.choice]++);
            s.put("counts", counts);
        }
        send(host, s);
    }

    private void sendPlayer(Player p) {
        if (p.connection == null) {
            return;
        }
        Map<String, Object> me = publicView(p);
        me.put("token", p.token);
        me.put("choice", p.choice);
        me.put("power", p.power);
        Map<String, Object> s = common();
        s.put("role", "player");
        s.put("me", me);
        send(p.connection, s);
    }

    private Map<String, Object> publicView(Player p) {
        Map<String, Object> v = new LinkedHashMap<>();
        v.put("id", p.id);
        v.put("name", p.name);
        v.put("look", p.look);
        v.put("connected", p.connected());
        v.put("answered", p.choice != null);
        v.put("score", p.score);
        v.put("rank", p.rank);
        v.put("previousRank", p.previousRank);
        v.put("streak", p.streak);
        v.put("gain", p.gain);
        v.put("right", p.right);
        return v;
    }

    static void error(WebSocketConnection to, String reason, String text) {
        send(to, Map.of("t", "error", "reason", reason, "text", text));
    }

    private static void send(WebSocketConnection to, Map<String, Object> message) {
        to.sendText(message).subscribe().with(
                ok -> {
                },
                failure -> LOG.debugf("Could not reach %s: %s", to.id(), failure.getMessage()));
    }
}
