package com.blurtzy.quiz;

import java.time.Instant;
import java.util.List;

import org.hibernate.annotations.TenantId;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Version;

@Entity
public class Quiz extends PanacheEntity {

    /**
     * The Keycloak user this quiz belongs to. Hibernate fills it in and adds it to every query, so
     * code that loads quizzes never sees anyone else's. See {@link com.blurtzy.account.OwnerResolver}.
     */
    @TenantId
    @Column(nullable = false, updatable = false, length = 255)
    public String owner;

    @Version
    public int version;

    @Column(nullable = false, length = 80)
    public String title;

    @Convert(converter = QuestionsConverter.class)
    @Column(nullable = false, columnDefinition = "text")
    public List<Question> questions;

    @Column(nullable = false)
    public Instant updatedAt;

    public boolean ready() {
        return !questions.isEmpty() && questions.stream().allMatch(Question::complete);
    }

    public String displayTitle(Wording wording) {
        return title.isBlank() ? wording.untitled : title;
    }
}
