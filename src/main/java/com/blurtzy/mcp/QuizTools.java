package com.blurtzy.mcp;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import com.blurtzy.quiz.Question;
import com.blurtzy.quiz.QuizResource;
import com.blurtzy.quiz.QuizResource.Draft;
import com.blurtzy.quiz.QuizResource.Full;
import com.blurtzy.quiz.QuizResource.Summary;
import com.blurtzy.quiz.Wording;

import io.quarkiverse.mcp.server.Tool;
import io.quarkiverse.mcp.server.Tool.Annotations;
import io.quarkiverse.mcp.server.ToolArg;
import io.quarkiverse.mcp.server.ToolCallException;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.inject.Singleton;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.ws.rs.NotFoundException;

/**
 * Everything the quiz editor can do, for AI assistants. It goes through {@link QuizResource}, so ownership,
 * limits and version checks are the same as in the browser. Error messages are written for the assistant,
 * which reads them and tries again.
 */
@Singleton
@Authenticated
public class QuizTools {

    private static final int MAX_QUESTIONS = 50;

    private static final String QUESTION = """
            A question has: text (up to 160 characters); answers (2 to 4, up to 80 characters each); \
            correct (zero-based positions of every right answer, so [0] means the first one); \
            seconds (time to answer, 5 to 120, usually 20); fact (optional fun fact shown with the \
            right answer, up to 200 characters, or null).""";
    private static final String VERSION = "The version from get_quiz or from the last change. Refused if the quiz has changed since.";
    private static final String NUMBER = "Which question, counted from 1";

    @Inject
    QuizResource quizzes;

    @ConfigProperty(name = "blurtzy.public-url", defaultValue = "http://localhost:8080")
    String publicUrl;

    /** Wrapped, because a bare empty list would reach the assistant as no answer at all. */
    public record Shelf(List<Summary> quizzes) {
    }

    /** What a change returns: enough for the next change, without sending all questions back. */
    public record Saved(Long id, String title, int version, int questionCount, boolean ready,
            List<Integer> incompleteQuestions, String editUrl) {
    }

    @Tool(name = "list_quizzes", description = "Lists the user's quizzes, last edited first. A quiz can be hosted once it is ready.",
            annotations = @Annotations(title = "List quizzes", readOnlyHint = true, destructiveHint = false, idempotentHint = true, openWorldHint = false))
    Shelf list() {
        return new Shelf(quizzes.list());
    }

    @Tool(name = "get_quiz", description = "Reads one quiz with all its questions and right answers.",
            annotations = @Annotations(title = "Read quiz", readOnlyHint = true, destructiveHint = false, idempotentHint = true, openWorldHint = false))
    Full get(@ToolArg(description = "Quiz id") long id) {
        return load(id);
    }

    @Tool(name = "create_quiz", description = "Creates a quiz with its questions. " + QUESTION,
            annotations = @Annotations(title = "Create quiz", destructiveHint = false, openWorldHint = false))
    Saved create(
            @ToolArg(description = "Title, up to 80 characters") @NotNull @Size(max = 80) String title,
            @ToolArg(description = "Up to 50 questions, in playing order") @NotNull @Size(max = MAX_QUESTIONS) List<@NotNull @Valid Question> questions) {
        return saved(quizzes.create(new Draft(title, questions, null)));
    }

    @Tool(name = "update_quiz", description = "Changes the title, replaces all questions, or both. Whatever is left out stays as it is. "
            + "Use it to reorder questions; for single ones use add_questions, update_question and delete_question. " + QUESTION,
            annotations = @Annotations(title = "Update quiz", idempotentHint = true, openWorldHint = false))
    @Transactional
    Saved update(
            @ToolArg(description = "Quiz id") long id,
            @ToolArg(description = VERSION) int version,
            @ToolArg(description = "New title, up to 80 characters", required = false) @Size(max = 80) String title,
            @ToolArg(description = "The complete new list of questions, in playing order", required = false) @Size(max = MAX_QUESTIONS) List<@NotNull @Valid Question> questions) {
        Full quiz = load(id, version);
        return save(quiz, title == null ? quiz.title() : title, questions == null ? quiz.questions() : questions);
    }

    @Tool(name = "copy_quiz", description = "Duplicates a quiz. The copy gets \"(copy)\" added to its title.",
            annotations = @Annotations(title = "Duplicate quiz", destructiveHint = false, openWorldHint = false))
    @Transactional
    Saved copy(@ToolArg(description = "Quiz id") long id) {
        load(id);
        return saved(quizzes.copy(id, Wording.EN));
    }

    @Tool(name = "delete_quiz", description = "Deletes a quiz with all its questions for good. Ask the user first.",
            annotations = @Annotations(title = "Delete quiz", destructiveHint = true, openWorldHint = false))
    @Transactional
    String delete(@ToolArg(description = "Quiz id") long id) {
        Full quiz = load(id);
        quizzes.delete(id);
        return "Deleted \"" + quiz.title() + "\"";
    }

    @Tool(name = "add_questions", description = "Adds questions to a quiz, which holds up to 50. " + QUESTION,
            annotations = @Annotations(title = "Add questions", destructiveHint = false, openWorldHint = false))
    @Transactional
    Saved addQuestions(
            @ToolArg(description = "Quiz id") long id,
            @ToolArg(description = "The new questions, in playing order") @NotEmpty @Size(max = MAX_QUESTIONS) List<@NotNull @Valid Question> questions,
            @ToolArg(description = "Number the first new question gets, counted from 1. Left out, they go to the end.", required = false) Integer position) {
        Full quiz = load(id);
        List<Question> all = new ArrayList<>(quiz.questions());
        if (all.size() + questions.size() > MAX_QUESTIONS) {
            throw new ToolCallException("A quiz holds up to 50 questions and this one already has " + all.size() + ".");
        }
        if (position != null && (position < 1 || position > all.size() + 1)) {
            throw new ToolCallException("position must be between 1 and " + (all.size() + 1) + ".");
        }
        all.addAll(position == null ? all.size() : position - 1, questions);
        return save(quiz, quiz.title(), all);
    }

    @Tool(name = "update_question", description = "Replaces one question. " + QUESTION,
            annotations = @Annotations(title = "Update question", idempotentHint = true, openWorldHint = false))
    @Transactional
    Saved updateQuestion(
            @ToolArg(description = "Quiz id") long id,
            @ToolArg(description = VERSION) int version,
            @ToolArg(description = NUMBER) int number,
            @ToolArg(description = "The complete new question") @NotNull @Valid Question question) {
        Full quiz = load(id, version);
        List<Question> all = new ArrayList<>(quiz.questions());
        all.set(index(number, all), question);
        return save(quiz, quiz.title(), all);
    }

    @Tool(name = "delete_question", description = "Removes one question from a quiz. The ones after it move up.",
            annotations = @Annotations(title = "Delete question", destructiveHint = true, openWorldHint = false))
    @Transactional
    Saved deleteQuestion(
            @ToolArg(description = "Quiz id") long id,
            @ToolArg(description = VERSION) int version,
            @ToolArg(description = NUMBER) int number) {
        Full quiz = load(id, version);
        List<Question> all = new ArrayList<>(quiz.questions());
        all.remove(index(number, all));
        return save(quiz, quiz.title(), all);
    }

    private Full load(long id) {
        try {
            return quizzes.get(id);
        } catch (NotFoundException e) {
            throw new ToolCallException("There is no quiz with id " + id + " in this account. list_quizzes shows the ids.");
        }
    }

    private Full load(long id, int version) {
        Full quiz = load(id);
        if (quiz.version() != version) {
            throw new ToolCallException("This quiz has changed and is now at version " + quiz.version()
                    + ". Read it again with get_quiz before changing it.");
        }
        return quiz;
    }

    private static int index(int number, List<Question> questions) {
        if (number < 1 || number > questions.size()) {
            throw new ToolCallException("There is no question " + number + ". This quiz has " + questions.size() + ".");
        }
        return number - 1;
    }

    private Saved save(Full quiz, String title, List<Question> questions) {
        return saved(quizzes.update(quiz.id(), new Draft(title, questions, quiz.version())));
    }

    private Saved saved(Full quiz) {
        List<Integer> incomplete = IntStream.range(0, quiz.questions().size())
                .filter(i -> !quiz.questions().get(i).complete()).mapToObj(i -> i + 1).toList();
        return new Saved(quiz.id(), quiz.title(), quiz.version(), quiz.questions().size(),
                !quiz.questions().isEmpty() && incomplete.isEmpty(), incomplete,
                publicUrl.replaceAll("/+$", "") + "/quizzes/" + quiz.id());
    }
}
