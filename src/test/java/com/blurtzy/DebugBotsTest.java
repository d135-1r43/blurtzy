package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URI;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.function.Predicate;

import org.junit.jupiter.api.Test;

import io.quarkus.test.common.http.TestHTTPResource;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import io.quarkus.websockets.next.BasicWebSocketConnector;
import io.restassured.http.ContentType;
import io.vertx.core.json.JsonObject;

@QuarkusTest
@TestProfile(DebugBotsTest.DebugOn.class)
class DebugBotsTest {

    public static class DebugOn implements QuarkusTestProfile {
        @Override
        public Map<String, String> getConfigOverrides() {
            return Map.of("blurtzy.debug", "true");
        }
    }

    @TestHTTPResource("/")
    URI base;

    private final BlockingQueue<JsonObject> inbox = new LinkedBlockingQueue<>();

    @Test
    void botsPlayARoundOnTheirOwn() throws Exception {
        int quiz = given().header("X-Blurtzy-Owner", "debug-bots-test-owner").contentType(ContentType.JSON).body("""
                {"title":"Bots","emoji":"🤖","questions":[
                  {"text":"One?","answers":["yes","no"],"correct":[0],"seconds":5}]}""")
                .post("/api/quizzes").then().statusCode(201).extract().path("id");
        JsonObject room = new JsonObject(given().header("X-Blurtzy-Owner", "debug-bots-test-owner")
                .contentType(ContentType.JSON).body("{\"quizId\":" + quiz + "}")
                .post("/api/games").then().statusCode(201).extract().asString());
        var host = BasicWebSocketConnector.create().baseUri(base).path("/ws/" + room.getString("code"))
                .onTextMessage((c, m) -> inbox.add(new JsonObject(m))).connectAndAwait();

        host.sendTextAndAwait(new JsonObject().put("t", "host").put("key", room.getString("hostKey")).encode());
        host.sendTextAndAwait("{\"t\":\"bots\",\"count\":20}");
        await(m -> m.getInteger("playerCount") == 20);
        host.sendTextAndAwait("{\"t\":\"bots\",\"count\":0}");
        await(m -> m.getInteger("playerCount") == 0);
        host.sendTextAndAwait("{\"t\":\"bots\",\"count\":20}");
        await(m -> m.getInteger("playerCount") == 20);

        host.sendTextAndAwait("{\"t\":\"next\"}");
        JsonObject reveal = await(m -> "REVEAL".equals(m.getString("phase")));
        assertEquals(20, reveal.getInteger("answered"));
        assertTrue(reveal.getJsonArray("counts").getInteger(0) > 0);
        host.closeAndAwait();
    }

    private JsonObject await(Predicate<JsonObject> wanted) throws InterruptedException {
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(8);
        while (System.nanoTime() < end) {
            JsonObject m = inbox.poll(100, TimeUnit.MILLISECONDS);
            if (m != null && wanted.test(m)) {
                return m;
            }
        }
        throw new AssertionError("Expected message never came");
    }
}
