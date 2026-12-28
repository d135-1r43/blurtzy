package com.blurtzy.mcp;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.IntStream;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import com.blurtzy.result.Participant.Answer;
import com.blurtzy.result.Report;
import com.blurtzy.result.Report.Insight;
import com.blurtzy.result.Report.Person;
import com.blurtzy.result.Report.QuestionStats;
import com.blurtzy.result.ResultResource;
import com.blurtzy.result.ResultResource.Summary;

import io.quarkiverse.mcp.server.Tool;
import io.quarkiverse.mcp.server.Tool.Annotations;
import io.quarkiverse.mcp.server.ToolArg;
import io.quarkiverse.mcp.server.ToolCallException;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.inject.Singleton;
import jakarta.ws.rs.NotFoundException;

/** Lets AI assistants read how games went, through {@link ResultResource}. Reading only: deleting stays in the browser. */
@Singleton
@Authenticated
public class ResultTools {

    private static final String ID = "Result id from list_results";

    @Inject
    ResultResource results;

    @ConfigProperty(name = "blurtzy.public-url", defaultValue = "http://localhost:8080")
    String publicUrl;

    public record Games(List<Summary> results) {
    }

    /** Question numbers instead of every single answer, because 200 people times 50 questions would flood the assistant. */
    public record Row(int rank, String name, int score, int rightPercent, List<Integer> right, List<Integer> wrong,
            List<Integer> unanswered) {
    }

    public record Result(UUID id, Long quizId, String title, Instant startedAt, int asked, int total, int rightPercent,
            List<Insight> insights, List<QuestionStats> questions, List<Row> ranking, String reportUrl) {
    }

    /** {@code stake} is 0 to 2; {@code answer}, {@code stake} and {@code seconds} are null if time ran out. */
    public record Given(String name, String answer, boolean right, Integer stake, Double seconds) {
    }

    public record Answers(QuestionStats question, List<Given> people) {
    }

    @Tool(name = "list_results", description = "Lists the games the user has hosted, latest first, with the number of players and the share of right answers. "
            + "Games of the same quiz share a quizId, so they can be compared.",
            annotations = @Annotations(title = "List results", readOnlyHint = true, destructiveHint = false, idempotentHint = true, openWorldHint = false))
    Games list(@ToolArg(description = "Only games of this quiz", required = false) Long quizId) {
        return new Games(results.list().stream().filter(r -> quizId == null || quizId.equals(r.quizId())).toList());
    }

    @Tool(name = "get_result", description = """
            Reads how one game went: insights, figures per question, and the full ranking with the numbers of the questions each \
            person got right, wrong or did not answer. Question numbers count from 1, answer positions in correct and counts from 0. \
            Players can raise the stake of an answer, which only pays off if it is right, so a raised stake \
            hints that they felt sure (late in a game it can also be a gamble). certainty is 0 to 100: a right answer with a raised stake \
            counts fully, a right one without counts half, a wrong or missing one nothing; the lowest are the least certain questions, and null means that nobody answered, probably because it was skipped. \
            Insight kinds: RETEACH fewer than half were right; MISCONCEPTION many picked the same wrong answer; OVERCONFIDENT many were wrong \
            with a raised stake; SHAKY mostly right but rarely with a raised stake; SOLID right and sure; SUPPORT people with under 40% right; \
            QUIET people who often did not answer in time. Names were typed in by the players.""",
            annotations = @Annotations(title = "Read result", readOnlyHint = true, destructiveHint = false, idempotentHint = true, openWorldHint = false))
    Result get(@ToolArg(description = ID) String id) {
        Report r = load(id);
        return new Result(r.id(), r.quizId(), r.title(), r.startedAt(), r.asked(), r.total(), r.rightPercent(), r.insights(), r.questions(),
                r.ranking().stream().map(ResultTools::row).toList(), publicUrl.replaceAll("/+$", "") + "/results/" + r.id());
    }

    @Tool(name = "get_question_answers", description = "Shows what each person answered to one question of a game, with their stake (0 to 2) and time.",
            annotations = @Annotations(title = "Read answers to a question", readOnlyHint = true, destructiveHint = false, idempotentHint = true, openWorldHint = false))
    Answers answers(@ToolArg(description = ID) String id, @ToolArg(description = "Which question, counted from 1") int number) {
        Report report = load(id);
        if (number < 1 || number > report.asked()) {
            throw new ToolCallException("There is no question " + number + ". This game asked " + report.asked() + ".");
        }
        QuestionStats question = report.questions().get(number - 1);
        List<Given> people = report.ranking().stream().filter(p -> p.answers().get(number - 1) != null)
                .map(p -> given(p.name(), p.answers().get(number - 1), question)).toList();
        return new Answers(question, people);
    }

    private static Given given(String name, Answer a, QuestionStats question) {
        return a.choice() == null ? new Given(name, null, false, null, null)
                : new Given(name, question.answers().get(a.choice()), a.right(), a.power(), Math.round(a.ms() / 100.0) / 10.0);
    }

    private static Row row(Person p) {
        return new Row(p.rank(), p.name(), p.score(), p.rightPercent(), numbers(p, Answer::right),
                numbers(p, a -> !a.right() && a.choice() != null), numbers(p, a -> a.choice() == null));
    }

    private static List<Integer> numbers(Person p, Predicate<Answer> test) {
        return IntStream.range(0, p.answers().size())
                .filter(i -> Objects.nonNull(p.answers().get(i)) && test.test(p.answers().get(i))).mapToObj(i -> i + 1).toList();
    }

    private Report load(String id) {
        try {
            return results.get(UUID.fromString(id));
        } catch (IllegalArgumentException | NotFoundException e) {
            throw new ToolCallException("There is no result with id " + id + " in this account. list_results shows the ids.");
        }
    }
}
