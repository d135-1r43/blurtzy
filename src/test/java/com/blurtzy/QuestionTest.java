package com.blurtzy;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.blurtzy.quiz.Question;

class QuestionTest {

    @Test
    void droppingBlankAnswersKeepsTheRightOnesRight() {
        Question q = new Question(" Pick ", List.of("a", " ", "c", "d"), List.of(2, 3), 20, " ").tidy();
        assertEquals(new Question("Pick", List.of("a", "c", "d"), List.of(1, 2), 20, null), q);
    }

    @Test
    void knowsWhenItCanBePlayed() {
        assertTrue(new Question("?", List.of("a", "b", ""), List.of(1), 20, null).complete());
        assertFalse(new Question("?", List.of("a", "b", ""), List.of(2), 20, null).complete());
        assertFalse(new Question("?", List.of("a", ""), List.of(0), 20, null).complete());
        assertFalse(new Question("?", List.of("a", "b"), List.of(), 20, null).complete());
        assertFalse(new Question(" ", List.of("a", "b"), List.of(0), 20, null).complete());
    }
}
