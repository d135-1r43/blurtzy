package com.blurtzy.quiz;

import java.util.List;

import org.jboss.resteasy.reactive.ResponseStatus;
import org.jboss.resteasy.reactive.RestHeader;

import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;

/**
 * There are no accounts: each browser sends a random token it made up, and only that token can
 * read a quiz with its answers or change it. The list never contains answers.
 */
@Path("/api/quizzes")
public class QuizResource {

    public static final String OWNER = "X-Blurtzy-Owner";

    public record Summary(Long id, String title, String emoji, int questionCount, boolean mine) {
        static Summary of(Quiz q) {
            return new Summary(q.id, q.title, q.emoji, q.questions.size(), q.ownerToken != null);
        }
    }

    public record Draft(
            @NotBlank @Size(max = 80) String title,
            @NotBlank @Size(max = 16) String emoji,
            @NotNull @Size(min = 1, max = 50) List<@NotNull @Valid Question> questions) {
    }

    public record Full(Long id, String title, String emoji, List<Question> questions) {
    }

    @GET
    public List<Summary> list(@RestHeader(OWNER) @NotNull @Size(min = 16, max = 64) String owner) {
        return Quiz.visibleTo(owner).stream().map(Summary::of).toList();
    }

    @GET
    @Path("/{id}")
    public Full get(Long id, @RestHeader(OWNER) @NotNull @Size(min = 16, max = 64) String owner) {
        Quiz q = owned(id, owner);
        return new Full(q.id, q.title, q.emoji, q.questions);
    }

    @POST
    @Transactional
    @ResponseStatus(201)
    public Summary create(@Valid @NotNull Draft draft,
            @RestHeader(OWNER) @NotNull @Size(min = 16, max = 64) String owner) {
        Quiz q = new Quiz();
        q.ownerToken = owner;
        apply(q, draft);
        q.persist();
        return Summary.of(q);
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Summary update(Long id, @Valid @NotNull Draft draft,
            @RestHeader(OWNER) @NotNull @Size(min = 16, max = 64) String owner) {
        Quiz q = owned(id, owner);
        apply(q, draft);
        return Summary.of(q);
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public void delete(Long id, @RestHeader(OWNER) @NotNull @Size(min = 16, max = 64) String owner) {
        owned(id, owner).delete();
    }

    private static Quiz owned(Long id, String owner) {
        Quiz q = Quiz.findById(id);
        if (q == null || !owner.equals(q.ownerToken)) {
            throw new NotFoundException();
        }
        return q;
    }

    private static void apply(Quiz q, Draft draft) {
        q.title = draft.title().strip();
        q.emoji = draft.emoji().strip();
        q.questions = List.copyOf(draft.questions());
    }
}
