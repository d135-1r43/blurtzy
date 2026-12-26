package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;

import org.junit.jupiter.api.Test;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.specification.RequestSpecification;

@QuarkusTest
class QuizResourceTest {

    static final String OWNER = "X-Blurtzy-Owner";
    static final String ALICE = "alice-alice-alice-alice";
    static final String BOB = "bob-bob-bob-bob-bob-bob";

    static final String VALID = """
            {"title":"%s","emoji":"🧪","questions":[
              {"text":"1+1?","answers":["2","3"],"correct":[0],"seconds":20,"fact":null}]}""";

    private static RequestSpecification as(String owner) {
        return given().header(OWNER, owner).contentType(ContentType.JSON);
    }

    @Test
    void startersAreListedWithoutAnswers() {
        String body = as(ALICE).get("/api/quizzes").then().statusCode(200)
                .body("size()", greaterThanOrEqualTo(3)).extract().asString();
        org.junit.jupiter.api.Assertions.assertFalse(body.contains("correct"));
    }

    @Test
    void ownerCanCreateReadUpdateAndDelete() {
        int id = as(ALICE).body(VALID.formatted("Mine")).post("/api/quizzes").then().statusCode(201)
                .body("mine", is(true)).extract().path("id");
        as(ALICE).get("/api/quizzes/" + id).then().statusCode(200).body("questions[0].correct[0]", is(0));
        as(ALICE).body(VALID.formatted("Renamed")).put("/api/quizzes/" + id).then().statusCode(200)
                .body("title", is("Renamed"));

        as(BOB).get("/api/quizzes").then().body("id", not(hasItem(id)));
        as(BOB).get("/api/quizzes/" + id).then().statusCode(404);
        as(BOB).body(VALID.formatted("Stolen")).put("/api/quizzes/" + id).then().statusCode(404);
        as(BOB).delete("/api/quizzes/" + id).then().statusCode(404);
        as(BOB).body("{\"quizId\":" + id + "}").post("/api/games").then().statusCode(404);

        as(ALICE).delete("/api/quizzes/" + id).then().statusCode(204);
        as(ALICE).get("/api/quizzes/" + id).then().statusCode(404);
    }

    @Test
    void brokenQuizzesAreRejected() {
        as(ALICE).body(VALID.formatted("")).post("/api/quizzes").then().statusCode(400);
        as(ALICE).body("""
                {"title":"x","emoji":"🧪","questions":[
                  {"text":"?","answers":["a","b"],"correct":[3],"seconds":20}]}""")
                .post("/api/quizzes").then().statusCode(400);
        given().get("/api/quizzes").then().statusCode(400);
    }
}
