package com.blurtzy.quiz;

import java.util.List;
import java.util.stream.IntStream;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * One question. {@code correct} holds the indexes of every right answer. Half-written questions
 * are valid, because the editor saves while people type; {@link #complete()} says whether it can be played.
 */
public record Question(
        @NotNull @Size(max = 160) String text,
        @NotNull @Size(min = 2, max = 4) List<@NotNull @Size(max = 80) String> answers,
        @NotNull @Size(max = 4) List<@NotNull @Min(0) @Max(3) Integer> correct,
        @NotNull @Min(5) @Max(120) int seconds,
        @Size(max = 200) String fact) {

    @JsonIgnore
    @AssertTrue(message = "correct answers must point at existing answers")
    public boolean isCorrectInRange() {
        return answers == null || correct == null
                || correct.stream().allMatch(i -> i == null || i < answers.size());
    }

    public boolean complete() {
        return !text.isBlank()
                && answers.stream().filter(a -> !a.isBlank()).count() >= 2
                && !correct.isEmpty()
                && correct.stream().noneMatch(i -> answers.get(i).isBlank());
    }

    /** What players see: empty answer slots are gone and the right-answer marks moved along. */
    public Question tidy() {
        List<Integer> kept = IntStream.range(0, answers.size()).filter(i -> !answers.get(i).isBlank()).boxed().toList();
        return new Question(text.strip(), kept.stream().map(i -> answers.get(i).strip()).toList(),
                IntStream.range(0, kept.size()).filter(i -> correct.contains(kept.get(i))).boxed().toList(),
                seconds, fact == null || fact.isBlank() ? null : fact.strip());
    }
}
