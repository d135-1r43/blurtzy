package com.blurtzy.game;

/** Everything a browser may send; {@code t} says which fields matter. */
public record ClientMessage(String t, String key, String name, Look look, String token,
        Integer choice, Integer power, String id, Integer question, Integer count) {
}
