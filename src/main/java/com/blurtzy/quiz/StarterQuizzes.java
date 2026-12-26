package com.blurtzy.quiz;

import java.util.List;

import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.transaction.Transactional;

/** Puts a few quizzes on the shelf the first time Blurtzy starts. */
@ApplicationScoped
public class StarterQuizzes {

    @Transactional
    void onStart(@Observes StartupEvent event) {
        if (Quiz.count("ownerToken is null") > 0) {
            return;
        }
        save("Snack attack", "🍩", List.of(
                q("Botanically speaking, which of these is a berry?", 20, "Bananas qualify. Strawberries and raspberries don't.",
                        List.of(2), "Strawberry", "Raspberry", "Banana", "Cherry"),
                q("What is hummus mostly made from?", 15, "Chickpeas, tahini, lemon and garlic.",
                        List.of(0), "Chickpeas", "Lentils", "Potatoes", "Cashews"),
                q("Honey can stay edible for years without a fridge.", 10, "It holds so little water that microbes can't grow.",
                        List.of(0), "True", "False"),
                q("Which two are nightshades?", 20, "Tomatoes and potatoes are cousins.",
                        List.of(0, 3), "Tomato", "Carrot", "Onion", "Potato"),
                q("Where does the croissant's crescent-shaped ancestor, the kipferl, come from?", 20,
                        "The kipferl was baked in Austria long before the flaky French version.",
                        List.of(1), "Spain", "Austria", "Portugal", "Greece")));
        save("Space is weird", "🪐", List.of(
                q("On which planet is a day longer than a year?", 20, "Venus takes about 243 Earth days to spin, 225 to orbit.",
                        List.of(1), "Mars", "Venus", "Saturn", "Neptune"),
                q("What colour is a sunset on Mars?", 20, "Fine dust lets the blue light through near the Sun.",
                        List.of(3), "Green", "Red", "Purple", "Blue"),
                q("How long does sunlight take to reach Earth?", 15, "Roughly 8 minutes and 20 seconds.",
                        List.of(2), "1 second", "1 minute", "8 minutes", "1 day"),
                q("You can hear an explosion in open space.", 10, "Sound needs something to travel through.",
                        List.of(1), "True", "False"),
                q("Which planet spins tipped over on its side?", 20, "Uranus is tilted by about 98 degrees.",
                        List.of(0), "Uranus", "Jupiter", "Mercury", "Earth")));
        save("Animals, but strange", "🐙", List.of(
                q("How many hearts does an octopus have?", 15, "Two feed the gills, one feeds the rest.",
                        List.of(2), "One", "Two", "Three", "Eight"),
                q("What shape is wombat poo?", 15, "Cubes. The gut wall does the shaping.",
                        List.of(0), "Cube", "Star", "Ring", "Spiral"),
                q("What is a group of flamingos called?", 20, "A flamboyance. Obviously.",
                        List.of(3), "A blush", "A wobble", "A parade", "A flamboyance"),
                q("Sea otters hold hands while they sleep.", 10, "Some do, so they don't drift apart.",
                        List.of(0), "True", "False"),
                q("Which of these can a butterfly taste with?", 20, "Sensors on its feet tell it what it landed on.",
                        List.of(1), "Its wings", "Its feet", "Its eyes", "Its belly")));
    }

    private static void save(String title, String emoji, List<Question> questions) {
        Quiz quiz = new Quiz();
        quiz.title = title;
        quiz.emoji = emoji;
        quiz.questions = questions;
        quiz.persist();
    }

    private static Question q(String text, int seconds, String fact, List<Integer> correct, String... answers) {
        return new Question(text, List.of(answers), correct, seconds, fact);
    }
}
