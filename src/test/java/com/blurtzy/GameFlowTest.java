package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URI;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.function.Predicate;

import org.junit.jupiter.api.Test;

import io.quarkus.test.common.http.TestHTTPResource;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.websockets.next.BasicWebSocketConnector;
import io.quarkus.websockets.next.WebSocketClientConnection;
import io.restassured.http.ContentType;
import io.vertx.core.json.JsonObject;

@QuarkusTest
class GameFlowTest {

    @TestHTTPResource("/")
    URI base;

    private class Client {
        final BlockingQueue<JsonObject> inbox = new LinkedBlockingQueue<>();
        final WebSocketClientConnection socket;

        Client(String code) {
            socket = BasicWebSocketConnector.create().baseUri(base).path("/ws/" + code)
                    .onTextMessage((c, m) -> inbox.add(new JsonObject(m))).connectAndAwait();
        }

        void send(JsonObject m) {
            socket.sendTextAndAwait(m.encode());
        }

        JsonObject await(Predicate<JsonObject> wanted) throws InterruptedException {
            long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
            while (System.nanoTime() < end) {
                JsonObject m = inbox.poll(100, TimeUnit.MILLISECONDS);
                if (m != null && wanted.test(m)) {
                    return m;
                }
            }
            throw new AssertionError("Expected message never came");
        }

        JsonObject phase(String phase) throws InterruptedException {
            return await(m -> phase.equals(m.getString("phase")));
        }

        JsonObject error() throws InterruptedException {
            return await(m -> "error".equals(m.getString("t")));
        }
    }

    private static JsonObject msg(String t) {
        return new JsonObject().put("t", t);
    }

    private static JsonObject join(String name) {
        return msg("join").put("name", name).put("look", new JsonObject().put("body", 1).put("color", 99).put("face", 0));
    }

    private static JsonObject answer(int question, int choice, int power) {
        return msg("answer").put("question", question).put("choice", choice).put("power", power);
    }

    private JsonObject room() {
        int quiz = given().auth().preemptive().basic("alice", "alice").contentType(ContentType.JSON).body("""
                {"title":"Flow","questions":[
                  {"text":"One?","answers":["yes","no"],"correct":[0],"seconds":20},
                  {"text":"Two?","answers":["yes","no"],"correct":[1],"seconds":20}]}""")
                .post("/api/quizzes").then().statusCode(201).extract().path("id");
        return new JsonObject(given().auth().preemptive().basic("alice", "alice").contentType(ContentType.JSON)
                .body("{\"quizId\":" + quiz + "}").post("/api/games").then().statusCode(201).extract().asString());
    }

    @Test
    void playsAWholeGame() throws Exception {
        JsonObject room = room();
        String code = room.getString("code");
        Client host = new Client(code);
        host.send(msg("host").put("key", room.getString("hostKey")));
        host.phase("LOBBY");

        Client ada = new Client(code);
        ada.send(join("Ada"));
        JsonObject adaMe = ada.phase("LOBBY").getJsonObject("me");
        assertEquals(7, adaMe.getJsonObject("look").getInteger("color"));
        Client bo = new Client(code.toLowerCase());
        bo.send(join("Bo"));
        bo.phase("LOBBY");

        Client copy = new Client(code);
        copy.send(join("ada"));
        assertEquals("name-taken", copy.error().getString("reason"));

        host.send(msg("next"));
        JsonObject ready = ada.phase("GET_READY");
        assertFalse(ready.getJsonObject("question").containsKey("answers"));
        JsonObject open = ada.phase("ANSWERING");
        assertFalse(open.getJsonObject("question").containsKey("correct"), "answers must not leak early");

        ada.send(answer(0, 0, 2));
        JsonObject locked = ada.await(m -> m.containsKey("me") && m.getJsonObject("me").getInteger("choice") != null);
        assertEquals("ANSWERING", locked.getString("phase"));
        JsonObject waiting = host.await(m -> "ANSWERING".equals(m.getString("phase")) && m.getInteger("answered") == 1);
        assertFalse(waiting.getJsonArray("players").encode().contains("choice"), "picks must not leak early");
        bo.phase("ANSWERING");
        bo.send(answer(0, 1, 2));

        JsonObject reveal = host.phase("REVEAL");
        assertEquals("[1,1]", reveal.getJsonArray("counts").encode());
        reveal.getJsonArray("players").stream().map(JsonObject.class::cast).forEach(p ->
                assertEquals("Ada".equals(p.getString("name")) ? 0 : 1, p.getInteger("choice"), "the reveal shows who picked what"));
        JsonObject adaScore = ada.phase("REVEAL").getJsonObject("me");
        assertTrue(adaScore.getInteger("score") > 1500, "a fast mega blurt pays double");
        assertEquals(1, adaScore.getInteger("rank"));
        assertEquals(0, bo.phase("REVEAL").getJsonObject("me").getInteger("score"), "scores never go below zero");

        host.send(msg("next"));
        host.phase("SCOREBOARD");
        host.send(msg("next"));
        assertTrue(ada.phase("ANSWERING").getBoolean("doublePoints"));

        // Ada's phone drops and comes back with her token.
        ada.socket.closeAndAwait();
        host.await(m -> m.getJsonArray("players").stream().map(JsonObject.class::cast)
                .anyMatch(p -> "Ada".equals(p.getString("name")) && !p.getBoolean("connected")));
        Client adaAgain = new Client(code);
        adaAgain.send(msg("join").put("token", adaMe.getString("token")));
        JsonObject back = adaAgain.phase("ANSWERING").getJsonObject("me");
        assertEquals(adaScore.getInteger("score"), back.getInteger("score"));

        adaAgain.send(answer(0, 1, 0)); // stale question index, must be ignored
        adaAgain.send(answer(1, 1, 0));
        // Wait until it counts: the host's message takes another connection and could overtake it
        adaAgain.await(m -> m.containsKey("me") && m.getJsonObject("me").getInteger("choice") != null);
        host.send(msg("next")); // host closes the question without Bo
        JsonObject last = adaAgain.phase("REVEAL").getJsonObject("me");
        assertTrue(last.getBoolean("right"));
        assertEquals(2, last.getInteger("streak"));
        host.send(msg("next"));
        JsonObject podium = host.phase("PODIUM");
        assertNotNull(podium.getJsonArray("players"));

        JsonObject report = result(podium.getString("resultId"), 2);
        assertEquals("Flow", report.getString("title"));
        assertEquals(50, report.getInteger("rightPercent"));
        JsonObject first = report.getJsonArray("ranking").getJsonObject(0);
        assertEquals("Ada", first.getString("name"));
        assertEquals(2, first.getInteger("right"));
        JsonObject second = report.getJsonArray("ranking").getJsonObject(1);
        assertEquals(1, second.getInteger("wrong"));
        assertEquals(1, second.getInteger("unanswered"));
        given().auth().preemptive().basic("bob", "bob").get("/api/results/" + podium.getString("resultId")).then().statusCode(404);
    }

    /** Results are written in the background, so they can take a moment. */
    private static JsonObject result(String id, int asked) throws InterruptedException {
        for (int i = 0; i < 50; i++) {
            var response = given().auth().preemptive().basic("alice", "alice").get("/api/results/" + id);
            if (response.statusCode() == 200 && response.path("asked").equals(asked)) {
                return new JsonObject(response.asString());
            }
            Thread.sleep(100);
        }
        throw new AssertionError("The result was never stored");
    }

    @Test
    void rudeNamesStayOut() throws Exception {
        Client player = new Client(room().getString("code"));
        player.send(join("Hurens0hn"));
        assertEquals("rude-name", player.error().getString("reason"));
        player.send(join("Ada"));
        assertEquals(1, player.phase("LOBBY").getInteger("playerCount"));
    }

    @Test
    void onlyTheHostSteers() throws Exception {
        JsonObject room = room();
        String code = room.getString("code");
        Client host = new Client(code);
        host.send(msg("host").put("key", room.getString("hostKey")));
        host.phase("LOBBY");

        Client eve = new Client(code);
        eve.send(msg("host").put("key", "guess"));
        assertEquals("not-host", eve.error().getString("reason"));
        eve.send(join("Eve"));
        String id = eve.phase("LOBBY").getJsonObject("me").getString("id");
        eve.send(msg("next"));
        eve.send(msg("kick").put("id", id));

        Client bob = new Client(code);
        bob.send(join("Bob"));
        assertEquals("LOBBY", bob.phase("LOBBY").getString("phase"));
        host.await(m -> m.getInteger("playerCount") == 2);
        host.send(msg("kick").put("id", id));
        assertEquals("kicked", eve.error().getString("reason"));
    }

    @Test
    void botsAreOffUnlessDebugIsOn() throws Exception {
        JsonObject room = room();
        Client host = new Client(room.getString("code"));
        host.send(msg("host").put("key", room.getString("hostKey")));
        assertFalse(host.phase("LOBBY").getBoolean("debug"));
        host.send(msg("bots").put("count", 5));
        Client ada = new Client(room.getString("code"));
        ada.send(join("Ada"));
        assertEquals(1, ada.phase("LOBBY").getInteger("playerCount"));
    }

    @Test
    void unknownRoomsSaySo() throws Exception {
        assertEquals("no-room", new Client("NOPE").error().getString("reason"));
    }
}
