package com.blurtzy.quiz;

import java.util.List;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** One question. {@code correct} holds the indexes of every right answer. */
public record Question(
        @NotBlank @Size(max = 160) String text,
        @NotNull @Size(min = 2, max = 4) List<@NotBlank @Size(max = 80) String> answers,
        @NotEmpty List<@NotNull @Min(0) @Max(3) Integer> correct,
        @Min(5) @Max(120) int seconds,
        @Size(max = 200) String fact) {

    @AssertTrue(message = "correct answers must point at existing answers")
    boolean isCorrectInRange() {
        return answers == null || correct == null
                || correct.stream().allMatch(i -> i == null || i < answers.size());
    }
}
