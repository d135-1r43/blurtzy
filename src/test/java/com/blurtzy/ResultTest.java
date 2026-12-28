package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.blurtzy.quiz.Question;
import com.blurtzy.result.Participant;
import com.blurtzy.result.Participant.Answer;
import com.blurtzy.result.ResultStore;
import com.blurtzy.result.ResultStore.Played;

import io.quarkiverse.mcp.server.ToolResponse;
import io.quarkiverse.mcp.server.test.McpAssured;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.path.json.JsonPath;
import io.restassured.response.ValidatableResponse;
import io.restassured.specification.RequestSpecification;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import jakarta.inject.Inject;

@QuarkusTest
class ResultTest {

    private static final List<Question> QUESTIONS = List.of(
            new Question("Capital; of Australia?", List.of("Sydney", "Canberra", "Perth"), List.of(1), 20, null),
            new Question("2+2?", List.of("4", "5"), List.of(0), 20, null),
            new Question("Hard?", List.of("a", "b"), List.of(0), 20, null));

    @Inject
    ResultStore store;

    private UUID id;

    private static RequestSpecification as(String user) {
        return given().auth().preemptive().basic(user, user);
    }

    private static Answer right(int choice, int power) {
        return new Answer(choice, power, 2_000, true, 900);
    }

    private static Answer wrong(int choice, int power) {
        return new Answer(choice, power, 4_500, false, -250);
    }

    private static Answer none() {
        return new Answer(null, 0, 20_000, false, 0);
    }

    private static List<Participant> players() {
        return List.of(
                new Participant("Ada", 2700, 1, List.of(right(1, 1), right(0, 2), right(0, 0))),
                new Participant("=1+1", 900, 2, List.of(wrong(0, 1), right(0, 1), none())),
                new Participant("Cem", 0, 4, List.of(wrong(0, 2), none(), none())),
                // Joined after the first question
                new Participant("Dörte", 900, 2, Arrays.asList(null, right(0, 1), right(0, 0))));
    }

    @BeforeEach
    void oneGame() {
        for (String user : List.of("alice", "bob")) {
            List<String> ids = as(user).get("/api/results").path("id");
            ids.forEach(old -> as(user).delete("/api/results/" + old).then().statusCode(204));
        }
        id = UUID.randomUUID();
        store.save(new Played(id, "alice", 7L, "Geo", Instant.parse("2026-12-01T10:00:00Z"), 5, QUESTIONS, players()));
    }

    private static List<String> lines(String csv) {
        assertTrue(csv.startsWith("\uFEFF"));
        return csv.substring(1).lines().toList();
    }

    @Test
    void sumsUpPeopleAndQuestions() {
        as("alice").get("/api/results").then().statusCode(200).body("$", hasSize(1))
                .body("[0].title", is("Geo")).body("[0].playerCount", is(4)).body("[0].asked", is(3)).body("[0].total", is(5))
                .body("[0].rightPercent", is(55)); // 6 of 11

        ValidatableResponse report = as("alice").get("/api/results/" + id).then().statusCode(200);
        report.body("ranking.name", contains("Ada", "=1+1", "Dörte", "Cem"))
                .body("ranking.rightPercent", contains(100, 33, 100, 0))
                .body("ranking[2].answers[0]", is((Object) null)).body("ranking[2].unanswered", is(0));
        report.body("questions[0].counts", contains(2, 1, 0)).body("questions[0].right", is(1)).body("questions[0].wrong", is(2))
                .body("questions[0].wrongRaised", is(2)).body("questions[0].averageSeconds", is(3.7f))
                .body("questions.certainty", contains(33, 75, 25)); // 2 of 6, 6 of 8, 2 of 8 half points
    }

    @Test
    void pointsOutWhatMatters() {
        JsonPath report = as("alice").get("/api/results/" + id).jsonPath();
        assertEquals(List.of("RETEACH", "MISCONCEPTION", "OVERCONFIDENT", "SHAKY", "SOLID", "SUPPORT", "QUIET"), report.getList("insights.kind"));
        assertEquals(List.of(1), report.getList("insights[0].questions"));
        assertEquals("Sydney", report.getString("insights[1].answer"));
        assertEquals(2, report.getInt("insights[1].count"));
        assertEquals(List.of(3), report.getList("insights[3].questions"));
        assertEquals(List.of(2), report.getList("insights[4].questions"));
        assertEquals(List.of("=1+1", "Cem"), report.getList("insights[5].people"));
        assertEquals(List.of("Cem"), report.getList("insights[6].people"));
    }

    @Test
    void skippedQuestionsSayNothingAboutTheGroup() {
        UUID skipped = UUID.randomUUID();
        store.save(new Played(skipped, "alice", 7L, "Skipped", Instant.now(), 1, QUESTIONS.subList(0, 1),
                List.of(new Participant("Ada", 0, 1, List.of(none())), new Participant("Bo", 0, 1, List.of(none())))));
        as("alice").get("/api/results/" + skipped).then().statusCode(200)
                .body("questions[0].certainty", is((Object) null)).body("questions[0].unanswered", is(2)).body("insights", hasSize(0));
    }

    @Test
    void laterStatesReplaceEarlierOnes() {
        store.save(new Played(id, "alice", 7L, "Geo", Instant.now(), 5, QUESTIONS.subList(0, 1), List.of()));
        as("alice").get("/api/results").then().body("$", hasSize(1)).body("[0].asked", is(1)).body("[0].rightPercent", is(0));
        as("alice").get("/api/results/" + id).then().statusCode(200).body("insights", hasSize(0));
    }

    @Test
    void exportsBothTables() {
        var response = as("alice").get("/api/results/" + id + "/ranking.csv?lang=de").then().statusCode(200)
                .contentType(containsString("text/csv"))
                .header("Content-Disposition", containsString("blurtzy-2026-12-01-ranking.csv")).extract();
        List<String> ranking = lines(new String(response.asByteArray(), java.nio.charset.StandardCharsets.UTF_8));
        assertEquals("Platz;Name;Punkte;Richtig;Falsch;Keine Antwort;Richtig %;\"1. Capital; of Australia?\";2. 2+2?;3. Hard?", ranking.get(0));
        assertEquals("2;'=1+1;900;1;1;1;33;falsch;richtig;keine Antwort", ranking.get(2), "names must not turn into formulas");
        assertEquals("2;Dörte;900;2;0;0;100;;richtig;richtig", ranking.get(3));

        List<String> answers = lines(new String(as("alice").get("/api/results/" + id + "/answers.csv").asByteArray(),
                java.nio.charset.StandardCharsets.UTF_8));
        assertEquals(12, answers.size(), "a head and 11 answers");
        assertEquals("1,Capital; of Australia?,Ada,Canberra,right,Canberra,1.5,2.0,900", answers.get(1));
        assertTrue(lines(as("alice").get("/api/results/" + id + "/answers.csv?lang=de").asString()).get(1).endsWith(";1,5;2,0;900"));
    }

    @Test
    void nobodyReachesSomeoneElsesResults() {
        as("bob").get("/api/results").then().body("$", hasSize(0));
        for (String path : List.of("", "/ranking.csv", "/answers.csv")) {
            as("bob").get("/api/results/" + id + path).then().statusCode(404);
            given().get("/api/results/" + id + path).then().statusCode(401);
        }
        as("bob").delete("/api/results/" + id).then().statusCode(404);
        as("alice").get("/api/results").then().body("id", hasItem(id.toString()));
        as("alice").delete("/api/results/" + id).then().statusCode(204);
        as("alice").get("/api/results").then().body("id", not(hasItem(id.toString())));
    }

    private static ToolResponse ask(String user, String tool, Map<String, Object> args) {
        var client = McpAssured.newStreamableClient().setBasicAuth(user, user).build().connect();
        try {
            AtomicReference<ToolResponse> response = new AtomicReference<>();
            client.when().toolsCall(tool, args, response::set).thenAssertResults();
            return response.get();
        } finally {
            client.disconnect();
        }
    }

    private static JsonObject answer(String tool, Map<String, Object> args) {
        ToolResponse response = ask("alice", tool, args);
        String text = response.firstContent().asText().text();
        assertFalse(response.isError(), text);
        return new JsonObject(text);
    }

    @Test
    void assistantsReadResults() {
        assertEquals(1, answer("list_results", Map.of()).getJsonArray("results").size());
        assertEquals(1, answer("list_results", Map.of("quizId", 7)).getJsonArray("results").size());
        assertEquals(0, answer("list_results", Map.of("quizId", 8)).getJsonArray("results").size());

        JsonObject result = answer("get_result", Map.of("id", id.toString()));
        assertTrue(result.getString("reportUrl").endsWith("/results/" + id));
        JsonObject second = result.getJsonArray("ranking").getJsonObject(1);
        assertEquals(new JsonArray().add(2), second.getJsonArray("right"));
        assertEquals(new JsonArray().add(1), second.getJsonArray("wrong"));
        assertEquals(new JsonArray().add(3), second.getJsonArray("unanswered"));

        JsonArray people = answer("get_question_answers", Map.of("id", id.toString(), "number", 1)).getJsonArray("people");
        assertEquals(3, people.size(), "without the one who joined later");
        assertEquals("Canberra", people.getJsonObject(0).getString("answer"));

        assertTrue(ask("alice", "get_question_answers", Map.of("id", id.toString(), "number", 4)).isError());
        assertTrue(ask("alice", "get_result", Map.of("id", "nonsense")).isError());
        assertTrue(ask("bob", "get_result", Map.of("id", id.toString())).isError());
    }
}
