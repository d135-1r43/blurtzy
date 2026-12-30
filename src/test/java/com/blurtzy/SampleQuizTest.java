package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import io.restassured.http.ContentType;
import io.restassured.path.json.JsonPath;
import io.restassured.specification.RequestSpecification;
import io.vertx.core.json.JsonObject;
import jakarta.inject.Inject;

/** The quiz and results that dev mode puts into the "dev" account. */
@QuarkusTest
@TestProfile(SampleQuizTest.DevData.class)
class SampleQuizTest {

    /** The id Keycloak gives the account, which is what the quiz has to belong to. */
    static final String DEV = devId();

    /** Not with JsonPath: it needs Groovy, which dev mode's test runner can't load this early. */
    private static String devId() {
        try {
            return new JsonObject(Files.readString(Path.of("keycloak/dev-users.json")))
                    .getJsonArray("users").getJsonObject(0).getString("id");
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public static class DevData implements QuarkusTestProfile {
        @Override
        public Map<String, String> getConfigOverrides() {
            return Map.of("quarkus.flyway.locations", "db/migration,db/dev",
                    "quarkus.security.users.embedded.users.\"" + DEV + "\"", "dev");
        }
    }

    @Inject
    Flyway flyway;

    private static RequestSpecification as(String user, String password) {
        return given().auth().preemptive().basic(user, password).contentType(ContentType.JSON);
    }

    @Test
    void comesWithResultsThatAddUp() {
        JsonPath list = as(DEV, "dev").get("/api/results").then().statusCode(200).body("$", hasSize(2)).extract().jsonPath();
        for (int i = 0; i < 2; i++) {
            as(DEV, "dev").get("/api/results/" + list.getString("[" + i + "].id")).then().statusCode(200)
                    .body("rightPercent", is(list.getInt("[" + i + "].rightPercent")))
                    .body("ranking", hasSize(list.getInt("[" + i + "].playerCount")))
                    .body("questions", hasSize(list.getInt("[" + i + "].asked")));
        }
    }

    @Test
    void belongsToTheDevAccountAndComesBackWithoutLosingEdits() {
        as(DEV, "dev").delete("/api/quizzes/-1").then().statusCode(204);
        flyway.migrate();
        as(DEV, "dev").get("/api/quizzes").then().statusCode(200)
                .body("title", contains("Sample quiz")).body("ready", contains(true));
        as("alice", "alice").get("/api/quizzes/-1").then().statusCode(404);
        as(DEV, "dev").body("{\"quizId\":-1}").post("/api/games").then().statusCode(201);

        Map<String, Object> quiz = as(DEV, "dev").get("/api/quizzes/-1").then()
                .body("questions", hasSize(5)).extract().as(Map.class);
        Map<String, Object> draft = Map.of("title", "Edited", "questions", quiz.get("questions"), "version", quiz.get("version"));
        // Passes the same length checks as the editor
        as(DEV, "dev").body(draft).put("/api/quizzes/-1").then().statusCode(200);
        flyway.migrate();
        as(DEV, "dev").get("/api/quizzes").then().body("title", contains("Edited"));
    }
}
