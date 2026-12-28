package com.blurtzy.result;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.TenantId;

import com.blurtzy.quiz.Question;
import com.blurtzy.quiz.QuestionsConverter;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

/** A played game. Its id is made up when the room opens, so the host screen can link here before anything is stored. */
@Entity
public class GameResult extends PanacheEntityBase {

    @Id
    public UUID id;

    /** The Keycloak user who hosted the game, see {@link com.blurtzy.quiz.Quiz#owner}. */
    @TenantId
    @Column(nullable = false, updatable = false, length = 255)
    public String owner;

    @Column(nullable = false)
    public Long quizId;

    @Column(nullable = false, length = 80)
    public String title;

    @Column(nullable = false)
    public Instant startedAt;

    /** How many questions the quiz had; fewer were asked if the host stopped early. */
    @Column(nullable = false)
    public int total;

    // These three repeat what is in the JSON, so that the list does not have to read it.
    @Column(nullable = false)
    public int asked;

    @Column(nullable = false)
    public int playerCount;

    @Column(nullable = false)
    public int rightPercent;

    /** The asked questions as they were played. */
    @Convert(converter = QuestionsConverter.class)
    @Column(nullable = false, columnDefinition = "text")
    public List<Question> questions;

    @Convert(converter = ParticipantsConverter.class)
    @Column(nullable = false, columnDefinition = "text")
    public List<Participant> participants;
}
