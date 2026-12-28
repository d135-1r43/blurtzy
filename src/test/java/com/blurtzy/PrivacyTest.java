package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.blurtzy.quiz.Question;
import com.blurtzy.result.Participant;
import com.blurtzy.result.ResultStore;
import com.blurtzy.result.ResultStore.Played;
import com.blurtzy.result.Retention;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.specification.RequestSpecification;
import jakarta.inject.Inject;

/** Data goes away when people delete their account, and results after twelve months. */
@QuarkusTest
class PrivacyTest {

    private static final Question QUESTION = new Question("2+2?", List.of("4", "5"), List.of(0), 20, null);

    @Inject
    ResultStore store;

    @Inject
    Retention retention;

    @Inject
    FakeAccounts accounts;

    private static RequestSpecification as(String user) {
        return given().auth().preemptive().basic(user, user).contentType(ContentType.JSON);
    }

    private static int count(String user, String what) {
        return as(user).get("/api/" + what).then().statusCode(200).extract().<List<?>> path("$").size();
    }

    private UUID played(String owner, String at) {
        UUID id = UUID.randomUUID();
        store.save(new Played(id, owner, 1L, "Sums", Instant.parse(at), 1, List.of(QUESTION),
                List.of(new Participant("Ada", 0, 1, List.of(new Participant.Answer(1, 0, 900, false, 0))))));
        return id;
    }

    private static int quiz(String owner) {
        return as(owner).body(java.util.Map.of("title", "Sums", "questions", List.of(QUESTION)))
                .post("/api/quizzes").then().statusCode(201).extract().path("id");
    }

    @BeforeEach
    void accountsWork() {
        accounts.reset(false);
    }

    @Test
    void deletingAnAccountTakesEverythingOfThatPersonOnly() {
        int hers = quiz("alice");
        quiz("bob");
        played("alice", "2026-12-01T10:00:00Z");
        UUID his = played("bob", "2026-12-01T10:00:00Z");
        int hisQuizzes = count("bob", "quizzes");
        String room = as("alice").body(java.util.Map.of("quizId", hers)).post("/api/games").then().statusCode(201).extract().path("code");

        as("alice").delete("/api/me").then().statusCode(204);

        assertEquals(List.of("alice"), accounts.deleted());
        as("alice").get("/api/quizzes").then().body("$", hasSize(0));
        as("alice").get("/api/results").then().body("$", hasSize(0));
        given().get("/api/games/" + room).then().body("exists", is(false));
        assertEquals(hisQuizzes, count("bob", "quizzes"));
        as("bob").get("/api/results/" + his).then().statusCode(200);
    }

    @Test
    void nothingIsLostWhenKeycloakRefuses() {
        quiz("alice");
        played("alice", "2026-12-01T10:00:00Z");
        int quizzes = count("alice", "quizzes");
        int results = count("alice", "results");
        accounts.reset(true);

        as("alice").delete("/api/me").then().statusCode(502);

        assertEquals(quizzes, count("alice", "quizzes"));
        assertEquals(results, count("alice", "results"));
    }

    @Test
    void visitorsCannotDeleteAnything() {
        given().delete("/api/me").then().statusCode(401);
        assertEquals(List.of(), accounts.deleted());
    }

    @Test
    void resultsGoAfterTwelveMonthsWhoeverOwnsThem() {
        String old = played("alice", "2019-03-01T09:59:59Z").toString();
        String alsoOld = played("bob", "2019-02-01T10:00:00Z").toString();
        String recent = played("alice", "2019-03-01T10:00:01Z").toString();

        assertEquals(2, retention.deleteOld(Instant.parse("2020-03-01T10:00:00Z")));

        as("alice").get("/api/results").then().body("id", hasItem(recent)).body("id", not(hasItem(old)));
        as("bob").get("/api/results").then().body("id", not(hasItem(alsoOld)));
        as("alice").delete("/api/results/" + recent).then().statusCode(204);
    }
}
