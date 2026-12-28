package com.blurtzy.result;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.blurtzy.account.OwnerResolver;
import com.blurtzy.quiz.Question;

import io.quarkus.hibernate.orm.PersistenceUnitExtension;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.context.control.ActivateRequestContext;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

/** Writes down running games. Nobody is signed in on the game's threads, so the owner comes along with the data. */
@ApplicationScoped
public class ResultStore {

    public record Played(UUID id, String owner, Long quizId, String title, Instant startedAt, int total,
            List<Question> questions, List<Participant> participants) {
    }

    @Inject
    @PersistenceUnitExtension
    OwnerResolver owner;

    /** Must run on a thread without a request, because it decides whose data this thread sees. */
    @ActivateRequestContext
    @Transactional
    public void save(Played game) {
        owner.actAs(game.owner());
        GameResult result = GameResult.findById(game.id());
        boolean isNew = result == null;
        if (isNew) {
            result = new GameResult();
            result.id = game.id();
            result.quizId = game.quizId();
            result.title = game.title();
            result.startedAt = game.startedAt();
            result.total = game.total();
        }
        result.asked = game.questions().size();
        result.playerCount = game.participants().size();
        result.rightPercent = Report.rightPercent(game.participants());
        result.questions = game.questions();
        result.participants = game.participants();
        if (isNew) {
            result.persist();
        }
    }
}
