package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertFalse;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.specification.RequestSpecification;

@QuarkusTest
class QuizResourceTest {

    static final String QUIZ = """
            {"title":"%s","version":%d,"questions":[
              {"text":"1+1?","answers":["2","3"],"correct":[0],"seconds":20,"fact":null}]}""";
    static final String HALF_WRITTEN = """
            {"title":"","questions":[
              {"text":"1+1?","answers":["2","","",""],"correct":[],"seconds":20}]}""";

    private static RequestSpecification as(String user) {
        return given().auth().preemptive().basic(user, user).contentType(ContentType.JSON);
    }

    private static int create(String user, String body) {
        return as(user).body(body).post("/api/quizzes").then().statusCode(201).extract().path("id");
    }

    @BeforeEach
    void emptyShelves() {
        for (String user : List.of("alice", "bob")) {
            List<Integer> ids = as(user).get("/api/quizzes").path("id");
            ids.forEach(id -> as(user).delete("/api/quizzes/" + id));
        }
    }

    @Test
    void newAccountsStartEmptyAndHoldManyQuizzes() {
        as("alice").get("/api/quizzes").then().statusCode(200).body("$", hasSize(0));
        create("alice", QUIZ.formatted("First", 0));
        create("alice", QUIZ.formatted("Second", 0));
        String body = as("alice").get("/api/quizzes").then().statusCode(200)
                .body("title", contains("Second", "First")).extract().asString();
        assertFalse(body.contains("correct"));
    }

    @Test
    void nobodyReachesSomeoneElsesQuiz() {
        int id = create("alice", QUIZ.formatted("Secret", 0));
        create("bob", QUIZ.formatted("Bob's", 0));

        as("bob").get("/api/quizzes").then().body("id", not(hasItem(id))).body("$", hasSize(1));
        as("bob").get("/api/quizzes/" + id).then().statusCode(404);
        as("bob").body(QUIZ.formatted("Stolen", 0)).put("/api/quizzes/" + id).then().statusCode(404);
        as("bob").post("/api/quizzes/" + id + "/copy").then().statusCode(404);
        as("bob").delete("/api/quizzes/" + id).then().statusCode(404);
        as("bob").body("{\"quizId\":" + id + "}").post("/api/games").then().statusCode(404);

        as("alice").get("/api/quizzes/" + id).then().statusCode(200).body("title", is("Secret"));
    }

    @Test
    void visitorsMustSignIn() {
        given().get("/api/quizzes").then().statusCode(401);
        given().contentType(ContentType.JSON).body(QUIZ.formatted("x", 0)).post("/api/quizzes").then().statusCode(401);
        given().contentType(ContentType.JSON).body("{\"quizId\":1}").post("/api/games").then().statusCode(401);
        given().get("/api/me").then().statusCode(401);
        given().get("/api/games/NOPE").then().statusCode(200).body("exists", is(false));
        as("alice").get("/api/me").then().statusCode(200).body("username", is("alice"));
    }

    @Test
    void updatesCopiesAndDeletes() {
        int id = create("alice", QUIZ.formatted("Mine", 0));
        as("alice").body(QUIZ.formatted("Renamed", 0)).put("/api/quizzes/" + id).then().statusCode(200)
                .body("title", is("Renamed")).body("version", is(1));
        as("alice").post("/api/quizzes/" + id + "/copy").then().statusCode(201)
                .body("title", is("Renamed (copy)")).body("questions[0].correct[0]", is(0));
        as("alice").delete("/api/quizzes/" + id).then().statusCode(204);
        as("alice").get("/api/quizzes/" + id).then().statusCode(404);
        as("alice").get("/api/quizzes").then().body("title", contains("Renamed (copy)"));
    }

    @Test
    void titlesTheServerWritesFollowTheLanguage() {
        int id = create("alice", QUIZ.formatted("", 0));
        String copy = "/api/quizzes/" + id + "/copy";
        as("alice").header("Accept-Language", "de").post(copy).then().body("title", is("Unbenanntes Quiz (Kopie)"));
        as("alice").header("Accept-Language", "fr, de-AT;q=0.8, en;q=0.5").post(copy).then().body("title", is("Unbenanntes Quiz (Kopie)"));
        as("alice").header("Accept-Language", "en-GB, de;q=0.5").post(copy).then().body("title", is("Untitled quiz (copy)"));
        as("alice").header("Accept-Language", "fr").post(copy).then().body("title", is("Untitled quiz (copy)"));

        int longest = create("alice", QUIZ.formatted("x".repeat(80), 0));
        as("alice").header("Accept-Language", "de").post("/api/quizzes/" + longest + "/copy").then().statusCode(201)
                .body("title", is("x".repeat(72) + " (Kopie)"));
    }

    @Test
    void aStaleEditorCannotOverwriteNewerChanges() {
        int id = create("alice", QUIZ.formatted("v0", 0));
        as("alice").body(QUIZ.formatted("v1", 0)).put("/api/quizzes/" + id).then().statusCode(200);
        as("alice").body(QUIZ.formatted("stale", 0)).put("/api/quizzes/" + id).then().statusCode(409);
        as("alice").get("/api/quizzes/" + id).then().body("title", is("v1"));
    }

    @Test
    void halfWrittenQuizzesAreSavedButCannotBeHosted() {
        int id = create("alice", HALF_WRITTEN);
        as("alice").get("/api/quizzes").then().body("ready", contains(false));
        as("alice").body("{\"quizId\":" + id + "}").post("/api/games").then().statusCode(409);
    }

    @Test
    void brokenQuizzesAreRejected() {
        as("alice").body("""
                {"title":"x","questions":[{"text":"?","answers":["a","b"],"correct":[3],"seconds":20}]}""")
                .post("/api/quizzes").then().statusCode(400);
        as("alice").body(QUIZ.formatted("x".repeat(81), 0)).post("/api/quizzes").then().statusCode(400);
    }
}
