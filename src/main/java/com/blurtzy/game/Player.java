package com.blurtzy.game;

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

    void clearRound() {
        choice = null;
        power = 0;
        speed = 0;
        gain = 0;
        right = false;
    }
}
