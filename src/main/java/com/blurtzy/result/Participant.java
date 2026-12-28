package com.blurtzy.result;

import java.util.List;

/** One player at the end of a game. {@code answers} has one entry per asked question, null where they had not joined yet. */
public record Participant(String name, int score, int rank, List<Answer> answers) {

    /**
     * @param choice the position of the picked answer, null when time ran out
     * @param power how far they raised the stake, 0 to 2
     * @param ms how long they took
     */
    public record Answer(Integer choice, int power, long ms, boolean right, int gain) {

        boolean given() {
            return choice != null;
        }

        /** People only raise the stake when they believe in their answer, so it tells how sure they were. */
        boolean raised() {
            return given() && power > 0;
        }
    }

    Answer answer(int question) {
        return question < answers.size() ? answers.get(question) : null;
    }
}
