package com.blurtzy;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

import com.blurtzy.game.Scoring;

class ScoringTest {

    @Test
    void fasterIsBetter() {
        assertEquals(1000, Scoring.gain(true, 1, 0, 0, false));
        assertEquals(400, Scoring.gain(true, 0, 0, 0, false));
    }

    @Test
    void biggerBlurtsRaiseTheStake() {
        assertEquals(2000, Scoring.gain(true, 1, 2, 0, false));
        assertEquals(0, Scoring.gain(false, 1, 0, 3, false));
        assertEquals(-250, Scoring.gain(false, 1, 1, 0, false));
        assertEquals(-500, Scoring.gain(false, 1, 2, 0, false));
    }

    @Test
    void streakBonusIsCappedAndTheFinalDoubles() {
        assertEquals(1200, Scoring.gain(true, 1, 0, 2, false));
        assertEquals(1500, Scoring.gain(true, 1, 0, 40, false));
        assertEquals(2000, Scoring.gain(true, 1, 0, 0, true));
        assertEquals(-1000, Scoring.gain(false, 1, 2, 0, true));
    }
}
