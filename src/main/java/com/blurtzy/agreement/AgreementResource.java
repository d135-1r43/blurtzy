package com.blurtzy.agreement;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import org.jboss.resteasy.reactive.ResponseStatus;

import io.quarkus.security.Authenticated;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.core.Response.Status;

/** The data processing agreement of the signed-in user's school. Hibernate limits every query here to their owner. */
@Path("/api/agreement")
@Authenticated
public class AgreementResource {

    /** The only text that can be agreed to right now. agreement.ts has the same constant, and the text. */
    static final String VERSION = "1.2";

    /** {@code authorised} confirms that this person may sign for the school. */
    public record Signature(
            @NotNull String version,
            @NotBlank @Size(max = 200) String party,
            @NotBlank @Size(max = 300) String address,
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 120) String position,
            @NotBlank @Email @Size(max = 255) String email,
            @AssertTrue boolean authorised) {
    }

    public record Signed(UUID id, String version, String party, String address, String name, String position, String email,
            Instant signedAt) {
        static Signed of(Agreement a) {
            return new Signed(a.id, a.version, a.party, a.address, a.name, a.position, a.email, a.signedAt);
        }
    }

    /** See {@link AgreementNotice}. */
    @Inject
    Event<Signed> concluded;

    /** The latest one, or 204 without any. */
    @GET
    public Signed latest() {
        Agreement latest = Agreement.find("order by signedAt desc").firstResult();
        return latest == null ? null : Signed.of(latest);
    }

    @POST
    @Transactional
    @ResponseStatus(201)
    public Signed conclude(@NotNull @Valid Signature s) {
        // An open tab may still show an older text
        if (!VERSION.equals(s.version()) || Agreement.count("version", VERSION) > 0) {
            throw new ClientErrorException(Status.CONFLICT);
        }
        Agreement a = new Agreement();
        a.id = UUID.randomUUID();
        a.version = VERSION;
        a.party = s.party().strip();
        a.address = s.address().strip();
        a.name = s.name().strip();
        a.position = s.position().strip();
        a.email = s.email().strip();
        a.signedAt = Instant.now().truncatedTo(ChronoUnit.SECONDS);
        a.persist();
        Signed signed = Signed.of(a);
        concluded.fire(signed);
        return signed;
    }
}
