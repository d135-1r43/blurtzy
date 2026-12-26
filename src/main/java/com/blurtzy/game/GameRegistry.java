package com.blurtzy.game;

import java.security.SecureRandom;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import com.blurtzy.quiz.Question;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.ServiceUnavailableException;

/** Rooms live in memory: a restart ends running games, quizzes stay in the database. */
@ApplicationScoped
public class GameRegistry {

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

    @PostConstruct
    void start() {
        timer = Executors.newScheduledThreadPool(2, Thread.ofPlatform().name("blurtzy-timer-", 0).daemon().factory());
        timer.scheduleAtFixedRate(() -> games.values().removeIf(g -> g.idleFor(IDLE_NANOS)), 5, 5, TimeUnit.MINUTES);
    }

    @PreDestroy
    void stop() {
        timer.shutdownNow();
    }

    public Game open(String title, List<Question> questions) {
        if (games.size() >= MAX_GAMES) {
            throw new ServiceUnavailableException();
        }
        while (true) {
            Game game = new Game(newCode(), title, questions, getReadyMs, debug, timer);
            if (games.putIfAbsent(game.code, game) == null) {
                return game;
            }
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
