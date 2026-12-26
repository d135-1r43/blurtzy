package com.blurtzy.quiz;

import java.util.List;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;

@Entity
public class Quiz extends PanacheEntity {

    @Column(nullable = false, length = 80)
    public String title;

    @Column(nullable = false, length = 16)
    public String emoji;

    /** Browser-generated secret of the author; null for the built-in quizzes. */
    @Column(length = 64)
    public String ownerToken;

    @Convert(converter = QuestionsConverter.class)
    @Column(nullable = false, length = 1_000_000)
    public List<Question> questions;

    public static List<Quiz> visibleTo(String owner) {
        return list("ownerToken is null or ownerToken = ?1 order by id desc", owner);
    }
}
