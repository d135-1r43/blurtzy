package com.blurtzy.quiz;

import java.time.Instant;
import java.util.List;

import org.jboss.resteasy.reactive.ResponseStatus;

import io.quarkus.security.Authenticated;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.Response.Status;

/** The signed-in user's quizzes. Hibernate limits every query here to their owner. */
@Path("/api/quizzes")
@Authenticated
public class QuizResource {

    public record Summary(Long id, String title, int questionCount, boolean ready, Instant updatedAt) {
        static Summary of(Quiz q) {
            return new Summary(q.id, q.title, q.questions.size(), q.ready(), q.updatedAt);
        }
    }

    /** {@code version} is the one the editor loaded; saving over a newer one is refused. New quizzes have none. */
    public record Draft(
            @NotNull @Size(max = 80) String title,
            @NotNull @Size(max = 50) List<@NotNull @Valid Question> questions,
            Integer version) {
    }

    public record Full(Long id, String title, List<Question> questions, int version, Instant updatedAt) {
        static Full of(Quiz q) {
            return new Full(q.id, q.title, q.questions, q.version, q.updatedAt);
        }
    }

    @GET
    public List<Summary> list() {
        return Quiz.<Quiz> list("order by updatedAt desc, id desc").stream().map(Summary::of).toList();
    }

    @GET
    @Path("/{id}")
    public Full get(Long id) {
        return Full.of(find(id));
    }

    @POST
    @Transactional
    @ResponseStatus(201)
    public Full create(@Valid @NotNull Draft draft) {
        return Full.of(store(new Quiz(), draft.title(), draft.questions()));
    }

    @POST
    @Path("/{id}/copy")
    @Transactional
    @ResponseStatus(201)
    public Full copy(Long id, @Context HttpHeaders headers) {
        return copy(id, Wording.of(headers));
    }

    public Full copy(Long id, Wording wording) {
        Quiz original = find(id);
        String title = original.displayTitle(wording);
        String start = title.substring(0, Math.min(title.length(), 80 - wording.copy.length()));
        return Full.of(store(new Quiz(), start + wording.copy, original.questions));
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Full update(Long id, @Valid @NotNull Draft draft) {
        Quiz quiz = find(id);
        if (!Integer.valueOf(quiz.version).equals(draft.version())) {
            throw new ClientErrorException("This quiz was changed somewhere else", Status.CONFLICT);
        }
        return Full.of(store(quiz, draft.title(), draft.questions()));
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public void delete(Long id) {
        find(id).delete();
    }

    private static Quiz find(Long id) {
        Quiz quiz = Quiz.findById(id);
        if (quiz == null) {
            throw new NotFoundException();
        }
        return quiz;
    }

    private static Quiz store(Quiz quiz, String title, List<Question> questions) {
        quiz.title = title.strip();
        quiz.questions = List.copyOf(questions);
        quiz.updatedAt = Instant.now();
        quiz.persistAndFlush();
        return quiz;
    }
}
