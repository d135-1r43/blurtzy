package com.blurtzy.game;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class NameFilterTest {

    @ParameterizedTest
    @ValueSource(strings = { "Arschloch", "Hurensohn", "Du Wichser", "Scheiße", "SCHEISSE", "Möse", "Moese", "Schwänze",
            "Fick dich", "Sieg Heil", "Hitler88",
            "fuck", "Motherfucker", "Asshole", "Big Dick", "BigDick", "dick69", "Shit!", "Penis",
            // Disguises
            "F u c k", "f.u.c.k", "fuuuuck", "Fück", "f*ck", "sh1t", "Arsch1och", "@r$chl0ch", "Hi tler", "hUrE", "ｆｕｃｋ",
            "fuсk" /* Cyrillic с */ })
    void refusesRudeNames(String name) {
        assertTrue(NameFilter.isRude(name), name);
    }

    @ParameterizedTest
    @ValueSource(strings = { "Ada", "Bo", "Ana L", "Ana L.", "Harshit", "Akshita", "Nazim", "Nazife", "Moses", "Mose",
            "Cassandra", "Assmann", "Dickens", "Hancock", "Scunthorpe", "Essex", "Slutsky", "Huremovic", "Pornchai", "Phuc",
            "Fickert", "Marsch", "Barsch", "Nigeria", "Niger", "Titus", "Arsenal", "Arsen", "Push it", "Schnitten",
            "Quiz Ass", "FCK Fan", "Therapist", "Jürgen", "Søren", "Zoë", "Дмитрий", "美咲", "🦄", "***", "1488 m", "Team 4", "7", "Schüler*in",
            // The debug bots
            "Glorb", "Mumbles", "Sir Drip", "Dribble", "Bonk" })
    void leavesRealNamesAlone(String name) {
        assertFalse(NameFilter.isRude(name), name);
    }
}
