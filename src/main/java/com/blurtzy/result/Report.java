package com.blurtzy.result;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.IntStream;

import com.blurtzy.quiz.Question;
import com.blurtzy.result.Participant.Answer;

/** What a teacher can learn from a game. The dashboard, the CSV files and the AI assistants all read this. */
public record Report(UUID id, Long quizId, String title, Instant startedAt, int asked, int total, int rightPercent,
        List<Person> ranking, List<QuestionStats> questions, List<Insight> insights) {

    public record Person(int rank, String name, int score, int right, int wrong, int unanswered, int rightPercent,
            List<Answer> answers) {

        int present() {
            return right + wrong + unanswered;
        }
    }

    /**
     * @param number counted from 1
     * @param counts how often each answer was picked
     * @param rightRaised right answers with a raised stake, part of {@code right}
     * @param wrongRaised wrong answers with a raised stake, part of {@code wrong}
     * @param certainty 0 to 100: right with a raised stake counts fully, right without one half, everything else nothing;
     *        null if nobody answered, because then the host probably skipped the question
     * @param averageSeconds null if nobody answered
     */
    public record QuestionStats(int number, String text, List<String> answers, List<Integer> correct, List<Integer> counts,
            int right, int rightRaised, int wrong, int wrongRaised, int unanswered, int rightPercent, Integer certainty,
            Double averageSeconds) {

        int present() {
            return right + wrong + unanswered;
        }
    }

    public enum Kind {
        /** Fewer than half were right. */
        RETEACH,
        /** Many picked the same wrong answer. */
        MISCONCEPTION,
        /** Many were wrong although they had raised the stake. */
        OVERCONFIDENT,
        /** Most were right, but few of them dared to raise the stake. */
        SHAKY,
        /** Right and sure. */
        SOLID,
        /** People with few right answers. */
        SUPPORT,
        /** People who often did not answer in time. */
        QUIET
    }

    /** {@code answer} and {@code count} are only set for a misconception. */
    public record Insight(Kind kind, List<Integer> questions, List<String> people, String answer, Integer count) {
    }

    private static final int MOST_MISCONCEPTIONS = 3;

    static Report of(GameResult game) {
        List<Person> ranking = game.participants.stream()
                .map(p -> person(p, game.asked))
                .sorted(Comparator.comparingInt(Person::rank).thenComparing(Person::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
        List<QuestionStats> questions = IntStream.range(0, game.asked)
                .mapToObj(i -> stats(i, game.questions.get(i), game.participants)).toList();
        return new Report(game.id, game.quizId, game.title, game.startedAt, game.asked, game.total, game.rightPercent,
                ranking, questions, insights(ranking, questions));
    }

    static int rightPercent(List<Participant> participants) {
        List<Answer> all = participants.stream().flatMap(p -> p.answers().stream()).filter(Objects::nonNull).toList();
        return percent(count(all, Answer::right), all.size());
    }

    private static Person person(Participant p, int asked) {
        // An ArrayList, because List.of and toList differ in whether they take null
        List<Answer> answers = new ArrayList<>();
        IntStream.range(0, asked).forEach(i -> answers.add(p.answer(i)));
        List<Answer> present = answers.stream().filter(Objects::nonNull).toList();
        int right = count(present, Answer::right);
        int unanswered = count(present, a -> !a.given());
        return new Person(p.rank(), p.name(), p.score(), right, present.size() - right - unanswered, unanswered,
                percent(right, present.size()), answers);
    }

    private static QuestionStats stats(int index, Question q, List<Participant> participants) {
        List<Answer> present = participants.stream().map(p -> p.answer(index)).filter(Objects::nonNull).toList();
        int right = count(present, Answer::right);
        int rightRaised = count(present, a -> a.right() && a.raised());
        int wrongRaised = count(present, a -> !a.right() && a.raised());
        int unanswered = count(present, a -> !a.given());
        int[] counts = new int[q.answers().size()];
        present.stream().filter(Answer::given).forEach(a -> counts[a.choice()]++);
        var ms = present.stream().filter(Answer::given).mapToLong(Answer::ms).average();
        return new QuestionStats(index + 1, q.text(), q.answers(), q.correct(), Arrays.stream(counts).boxed().toList(),
                right, rightRaised, present.size() - right - unanswered, wrongRaised, unanswered,
                percent(right, present.size()), unanswered == present.size() ? null : percent(right + rightRaised, 2 * present.size()),
                ms.isPresent() ? Math.round(ms.getAsDouble() / 100) / 10.0 : null);
    }

    private static List<Insight> insights(List<Person> ranking, List<QuestionStats> all) {
        List<QuestionStats> questions = all.stream().filter(q -> q.certainty() != null).toList();
        List<Insight> found = new ArrayList<>();
        about(found, Kind.RETEACH, questions, q -> 2 * q.right() < q.present());
        questions.stream().map(Report::misconception).filter(Objects::nonNull)
                .sorted(Comparator.comparing(Insight::count).reversed()).limit(MOST_MISCONCEPTIONS).forEach(found::add);
        about(found, Kind.OVERCONFIDENT, questions, q -> q.wrongRaised() >= 2 && 4 * q.wrongRaised() >= q.present());
        // If hardly anyone ever raised the stake, a low stake says nothing about a question.
        int raised = questions.stream().mapToInt(q -> q.rightRaised() + q.wrongRaised()).sum();
        int given = questions.stream().mapToInt(q -> q.right() + q.wrong()).sum();
        if (5 * raised >= given) {
            about(found, Kind.SHAKY, questions, q -> 2 * q.right() >= q.present() && q.right() >= 2 && 3 * q.rightRaised() < q.right());
        }
        about(found, Kind.SOLID, questions, q -> q.certainty() >= 75);
        people(found, Kind.SUPPORT, ranking, p -> p.present() >= 3 && p.rightPercent() < 40);
        people(found, Kind.QUIET, ranking, p -> p.unanswered() >= 2 && 3 * p.unanswered() >= p.present());
        return found;
    }

    private static Insight misconception(QuestionStats q) {
        int top = IntStream.range(0, q.counts().size()).filter(i -> !q.correct().contains(i)).boxed()
                .max(Comparator.comparing(q.counts()::get)).orElse(-1);
        if (top < 0 || q.counts().get(top) < 2 || 3 * q.counts().get(top) < q.present()) {
            return null;
        }
        return new Insight(Kind.MISCONCEPTION, List.of(q.number()), List.of(), q.answers().get(top), q.counts().get(top));
    }

    private static void about(List<Insight> found, Kind kind, List<QuestionStats> questions, Predicate<QuestionStats> test) {
        List<Integer> numbers = questions.stream().filter(test).map(QuestionStats::number).toList();
        if (!numbers.isEmpty()) {
            found.add(new Insight(kind, numbers, List.of(), null, null));
        }
    }

    private static void people(List<Insight> found, Kind kind, List<Person> ranking, Predicate<Person> test) {
        List<String> names = ranking.stream().filter(test).map(Person::name).toList();
        if (!names.isEmpty()) {
            found.add(new Insight(kind, List.of(), names, null, null));
        }
    }

    private static <T> int count(Collection<T> all, Predicate<T> test) {
        return (int) all.stream().filter(test).count();
    }

    private static int percent(int part, int whole) {
        return whole == 0 ? 0 : Math.round(100f * part / whole);
    }
}
