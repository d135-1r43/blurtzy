package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import io.quarkiverse.mcp.server.ToolResponse;
import io.quarkiverse.mcp.server.test.McpAssured;
import io.quarkiverse.mcp.server.test.McpAssured.McpStreamableTestClient;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;

@QuarkusTest
class QuizToolsTest {

    McpStreamableTestClient alice;
    McpStreamableTestClient bob;

    private static McpStreamableTestClient connect(String user) {
        return McpAssured.newStreamableClient().setBasicAuth(user, user).build().connect();
    }

    private static Map<String, Object> question(String text, Integer... correct) {
        Map<String, Object> question = new HashMap<>();
        question.put("text", text);
        question.put("answers", List.of("One", "Two", "Three"));
        question.put("correct", List.of(correct));
        question.put("seconds", 20);
        return question;
    }

    private static ToolResponse call(McpStreamableTestClient user, String tool, Map<String, Object> args) {
        AtomicReference<ToolResponse> response = new AtomicReference<>();
        user.when().toolsCall(tool, args, response::set).thenAssertResults();
        return response.get();
    }

    private static JsonObject ok(McpStreamableTestClient user, String tool, Map<String, Object> args) {
        ToolResponse response = call(user, tool, args);
        String text = response.content().isEmpty() ? "" : response.firstContent().asText().text();
        assertFalse(response.isError(), text);
        return new JsonObject(text);
    }

    private static String refused(McpStreamableTestClient user, String tool, Map<String, Object> args) {
        ToolResponse response = call(user, tool, args);
        assertTrue(response.isError(), tool + " should have been refused");
        return response.firstContent().asText().text();
    }

    private static List<String> texts(JsonObject quiz) {
        return quiz.getJsonArray("questions").stream().map(q -> ((JsonObject) q).getString("text")).toList();
    }

    private JsonObject create(Object... questions) {
        return ok(alice, "create_quiz", Map.of("title", "Numbers", "questions", List.of(questions)));
    }

    @BeforeEach
    void signIn() {
        for (String user : List.of("alice", "bob")) {
            List<Integer> ids = given().auth().preemptive().basic(user, user).get("/api/quizzes").path("id");
            ids.forEach(id -> given().auth().preemptive().basic(user, user).delete("/api/quizzes/" + id));
        }
        alice = connect("alice");
        bob = connect("bob");
    }

    @AfterEach
    void leave() {
        alice.disconnect();
        bob.disconnect();
    }

    @Test
    void offersEveryOperation() {
        alice.when().toolsList(page -> {
            Set<String> names = new HashSet<>();
            page.tools().forEach(tool -> names.add(tool.name()));
            assertEquals(Set.of("list_quizzes", "get_quiz", "create_quiz", "update_quiz", "copy_quiz", "delete_quiz",
                    "add_questions", "update_question", "delete_question",
                    "list_results", "get_result", "get_question_answers"), names);
        }).thenAssertResults();
    }

    @Test
    void createsReadsUpdatesCopiesAndDeletesQuizzes() {
        JsonObject made = create(question("First?", 0), question("Second?", 1, 2));
        long id = made.getLong("id");
        assertTrue(made.getBoolean("ready"));
        assertTrue(made.getString("editUrl").endsWith("/quizzes/" + id));

        JsonObject renamed = ok(alice, "update_quiz", Map.of("id", id, "version", made.getInteger("version"), "title", "Digits"));
        assertEquals("Digits", renamed.getString("title"));
        assertEquals(2, renamed.getInteger("questionCount"));

        JsonObject read = ok(alice, "get_quiz", Map.of("id", id));
        assertEquals(List.of("First?", "Second?"), texts(read));
        assertEquals(new JsonArray().add(1).add(2), read.getJsonArray("questions").getJsonObject(1).getJsonArray("correct"));

        JsonObject copy = ok(alice, "copy_quiz", Map.of("id", id));
        assertEquals("Digits (copy)", copy.getString("title"));

        assertFalse(call(alice, "delete_quiz", Map.of("id", id)).isError());
        JsonArray left = ok(alice, "list_quizzes", Map.of()).getJsonArray("quizzes");
        assertEquals(1, left.size());
        assertEquals("Digits (copy)", left.getJsonObject(0).getString("title"));
    }

    @Test
    void editsSingleQuestions() {
        long id = create(question("A?", 0), question("C?", 0)).getLong("id");
        ok(alice, "add_questions", Map.of("id", id, "position", 2, "questions", List.of(question("B?", 0))));
        JsonObject added = ok(alice, "add_questions", Map.of("id", id, "questions", List.of(question("D?", 0))));
        assertEquals(List.of("A?", "B?", "C?", "D?"), texts(ok(alice, "get_quiz", Map.of("id", id))));

        JsonObject changed = ok(alice, "update_question",
                Map.of("id", id, "version", added.getInteger("version"), "number", 1, "question", question("Z?")));
        assertFalse(changed.getBoolean("ready"));
        assertEquals(new JsonArray().add(1), changed.getJsonArray("incompleteQuestions"));

        ok(alice, "delete_question", Map.of("id", id, "version", changed.getInteger("version"), "number", 2));
        assertEquals(List.of("Z?", "C?", "D?"), texts(ok(alice, "get_quiz", Map.of("id", id))));
    }

    @Test
    void changesBasedOnAnOldVersionAreRefused() {
        JsonObject made = create(question("A?", 0));
        long id = made.getLong("id");
        int old = made.getInteger("version");
        ok(alice, "update_quiz", Map.of("id", id, "version", old, "title", "Newer"));

        assertTrue(refused(alice, "update_quiz", Map.of("id", id, "version", old, "title", "Stale")).contains("get_quiz"));
        refused(alice, "update_question", Map.of("id", id, "version", old, "number", 1, "question", question("X?", 0)));
        refused(alice, "delete_question", Map.of("id", id, "version", old, "number", 1));
        assertEquals("Newer", ok(alice, "get_quiz", Map.of("id", id)).getString("title"));
    }

    @Test
    void nobodyReachesSomeoneElsesQuiz() {
        JsonObject made = create(question("Secret?", 0));
        long id = made.getLong("id");
        int version = made.getInteger("version");

        assertEquals(new JsonArray(), ok(bob, "list_quizzes", Map.of()).getJsonArray("quizzes"));
        refused(bob, "get_quiz", Map.of("id", id));
        refused(bob, "update_quiz", Map.of("id", id, "version", version, "title", "Stolen"));
        refused(bob, "copy_quiz", Map.of("id", id));
        refused(bob, "delete_quiz", Map.of("id", id));
        refused(bob, "add_questions", Map.of("id", id, "questions", List.of(question("X?", 0))));
        refused(bob, "update_question", Map.of("id", id, "version", version, "number", 1, "question", question("X?", 0)));
        refused(bob, "delete_question", Map.of("id", id, "version", version, "number", 1));
        assertEquals(List.of("Secret?"), texts(ok(alice, "get_quiz", Map.of("id", id))));
    }

    @Test
    void theEditorsLimitsApply() {
        assertTrue(refused(alice, "create_quiz", Map.of("title", "x".repeat(81), "questions", List.of())).contains("title"));
        assertTrue(refused(alice, "create_quiz", Map.of("title", "x", "questions", List.of(question("x".repeat(161), 0)))).contains("text"));
        refused(alice, "create_quiz", Map.of("title", "x", "questions", List.of(question("?", 3))));

        List<Object> many = new ArrayList<>();
        for (int i = 0; i < 49; i++) {
            many.add(question(i + "?", 0));
        }
        long id = create(many.toArray()).getLong("id");
        assertTrue(refused(alice, "add_questions", Map.of("id", id, "questions", List.of(question("a", 0), question("b", 0)))).contains("50"));
        refused(alice, "add_questions", Map.of("id", id, "position", 51, "questions", List.of(question("a", 0))));
    }

    @Test
    void visitorsMustSignIn() {
        given().contentType(ContentType.JSON).accept("application/json, text/event-stream")
                .body("{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}")
                .post("/mcp").then().statusCode(401);
    }
}
