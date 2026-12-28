package com.blurtzy.game;

import java.security.SecureRandom;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import com.blurtzy.quiz.Question;
import com.blurtzy.result.ResultStore;
import com.blurtzy.result.ResultStore.Played;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.ServiceUnavailableException;

/** Rooms live in memory: a restart ends running games, quizzes and the results so far stay in the database. */
@ApplicationScoped
public class GameRegistry {

    private static final Logger LOG = Logger.getLogger(GameRegistry.class);
    private static final int MAX_GAMES = 500;
    private static final long IDLE_NANOS = TimeUnit.HOURS.toNanos(2);
    /** Codes are made to be shouted across a room; lookalike and easily misheard letters are left out. */
    private static final String CONSONANTS = "BDGLMRTVWZ";
    private static final String VOWELS = "AEIOU";

    @ConfigProperty(name = "blurtzy.get-ready-ms")
    long getReadyMs;

    @ConfigProperty(name = "blurtzy.debug")
    boolean debug;

    private final Map<String, Game> games = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private ScheduledExecutorService timer;
    /** A single thread, so that a later state of a game never gets overwritten by an earlier one. */
    private ExecutorService writer;

    @Inject
    ResultStore results;

    @PostConstruct
    void start() {
        timer = Executors.newScheduledThreadPool(2, Thread.ofPlatform().name("blurtzy-timer-", 0).daemon().factory());
        writer = Executors.newSingleThreadExecutor(Thread.ofPlatform().name("blurtzy-results").daemon().factory());
        timer.scheduleAtFixedRate(() -> games.values().removeIf(g -> g.idleFor(IDLE_NANOS)), 5, 5, TimeUnit.MINUTES);
    }

    private void record(Played game) {
        writer.execute(() -> {
            try {
                results.save(game);
            } catch (RuntimeException e) {
                LOG.errorf(e, "Could not store result %s", game.id());
            }
        });
    }

    @PreDestroy
    void stop() {
        timer.shutdownNow();
        writer.close();
    }

    public Game open(String owner, Long quizId, String title, List<Question> questions) {
        if (games.size() >= MAX_GAMES) {
            throw new ServiceUnavailableException();
        }
        while (true) {
            Game game = new Game(newCode(), owner, quizId, title, questions, getReadyMs, debug, timer, this::record);
            if (games.putIfAbsent(game.code, game) == null) {
                return game;
            }
        }
    }

    /** Ends every room of someone whose data is about to be deleted. Afterwards nothing of theirs is waiting to be stored. */
    public void closeAll(String owner) {
        games.values().removeIf(g -> g.endIfOwnedBy(owner));
        try {
            writer.submit(() -> {
            }).get(10, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ServiceUnavailableException();
        } catch (ExecutionException | TimeoutException e) {
            throw new ServiceUnavailableException();
        }
    }

    public Game find(String code) {
        return code == null ? null : games.get(code.toUpperCase(Locale.ROOT));
    }

    private String newCode() {
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < 5; i++) {
            String letters = i % 2 == 0 ? CONSONANTS : VOWELS;
            code.append(letters.charAt(random.nextInt(letters.length())));
        }
        return code.toString();
    }
}
