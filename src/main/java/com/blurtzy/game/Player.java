package com.blurtzy.game;

import java.util.ArrayList;
import java.util.List;

import com.blurtzy.result.Participant;
import com.blurtzy.result.Participant.Answer;

import io.quarkus.websockets.next.WebSocketConnection;

/** Mutable player state, only touched while holding the game's lock. */
class Player {
    final String id;
    final String token;
    final String name;
    final Look look;
    /** Debug players have no browser; the server answers for them. */
    final boolean bot;
    WebSocketConnection connection;

    int score;
    int rank;
    int previousRank;
    int streak;

    Integer choice;
    int power;
    double speed;
    int gain;
    boolean right;
    /** One entry per asked question, null for those before this player joined. */
    final List<Answer> answers = new ArrayList<>();

    Player(String id, String token, String name, Look look, boolean bot, WebSocketConnection connection) {
        this.id = id;
        this.token = token;
        this.name = name;
        this.look = look;
        this.bot = bot;
        this.connection = connection;
    }

    boolean connected() {
        return bot || connection != null;
    }

    /** Called once per question, after it was scored. */
    void remember(int question, long phaseMs) {
        while (answers.size() < question) {
            answers.add(null);
        }
        answers.add(new Answer(choice, power, choice == null ? phaseMs : Math.round((1 - speed) * phaseMs), right, gain));
    }

    Participant participant() {
        // Copied, because it is stored on another thread while the game goes on
        return new Participant(name, score, rank, new ArrayList<>(answers));
    }

    void clearRound() {
        choice = null;
        power = 0;
        speed = 0;
        gain = 0;
        right = false;
    }
}
