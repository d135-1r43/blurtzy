package com.blurtzy;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import io.quarkus.mailer.Mail;
import io.quarkus.mailer.MockMailbox;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.specification.RequestSpecification;
import jakarta.inject.Inject;

@QuarkusTest
class AgreementTest {

    @Inject
    FakeAccounts accounts;

    @Inject
    MockMailbox mailbox;

    private static RequestSpecification as(String user) {
        return given().auth().preemptive().basic(user, user).contentType(ContentType.JSON);
    }

    private static Map<String, Object> signature() {
        return new HashMap<>(Map.of("version", "1.2", "party", " Test School ", "address", "Street 1\n12345 Town", "name", "Kim",
                "position", "Head", "email", "kim@example.test", "authorised", true));
    }

    @BeforeEach
    void nobodyHasOne() {
        accounts.reset(false);
        mailbox.clear();
        as("alice").delete("/api/me").then().statusCode(204);
        as("bob").delete("/api/me").then().statusCode(204);
    }

    @Test
    void isConcludedOnceAndOnlyVisibleToItsAccount() {
        as("alice").get("/api/agreement").then().statusCode(204);
        as("alice").body(signature()).post("/api/agreement").then().statusCode(201).body("party", is("Test School"));
        as("alice").body(signature()).post("/api/agreement").then().statusCode(409);
        as("alice").get("/api/agreement").then().statusCode(200).body("name", is("Kim")).body("signedAt", notNullValue());
        as("bob").get("/api/agreement").then().statusCode(204);
        as("bob").body(signature()).post("/api/agreement").then().statusCode(201);
        given().get("/api/agreement").then().statusCode(401);
    }

    @Test
    void needsEveryDetailAndTheCurrentText() {
        for (var wrong : Map.<String, Object> of("party", " ", "address", "", "name", "", "position", "", "email", "nope", "authorised", false)
                .entrySet()) {
            Map<String, Object> s = signature();
            s.put(wrong.getKey(), wrong.getValue());
            as("alice").body(s).post("/api/agreement").then().statusCode(400);
        }
        Map<String, Object> outdated = signature();
        outdated.put("version", "0.9");
        as("alice").body(outdated).post("/api/agreement").then().statusCode(409);
        as("alice").get("/api/agreement").then().statusCode(204);
    }

    @Test
    void theOperatorHearsAboutItOnceAndWithoutPersonalData() throws Exception {
        String id = as("alice").body(signature()).post("/api/agreement").then().statusCode(201).extract().path("id");
        as("alice").body(signature()).post("/api/agreement").then().statusCode(409);
        for (int i = 0; i < 50 && mailbox.getTotalMessagesSent() == 0; i++) {
            Thread.sleep(100);
        }
        List<Mail> mails = mailbox.getMailsSentTo("operator@example.test");
        assertEquals(1, mails.size());
        String text = mails.get(0).getText();
        assertTrue(text.contains("Test School") && text.contains(id), text);
        assertFalse(text.contains("Kim") || text.contains("kim@example.test"), text);
    }

    @Test
    void goesWithTheAccount() {
        as("alice").body(signature()).post("/api/agreement").then().statusCode(201);
        as("alice").delete("/api/me").then().statusCode(204);
        as("alice").get("/api/agreement").then().statusCode(204);
    }

    @Test
    void theFrontendShowsTheSameVersion() throws Exception {
        assertTrue(Files.readString(Path.of("src/main/webui/src/agreement.ts")).contains("export const VERSION = '1.2';"));
    }
}
