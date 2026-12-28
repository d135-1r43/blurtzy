package com.blurtzy.result;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import org.jboss.resteasy.reactive.RestQuery;

import io.quarkus.security.Authenticated;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/** The games the signed-in user has hosted. Hibernate limits every query here to their owner. */
@Path("/api/results")
@Authenticated
public class ResultResource {

    private static final String CSV = "text/csv;charset=UTF-8";

    public record Summary(UUID id, Long quizId, String title, Instant startedAt, int total, int asked, int playerCount,
            int rightPercent) {
    }

    @GET
    public List<Summary> list() {
        return GameResult.find("order by startedAt desc").project(Summary.class).list();
    }

    @GET
    @Path("/{id}")
    @Produces(MediaType.APPLICATION_JSON)
    public Report get(UUID id) {
        return Report.of(find(id));
    }

    @GET
    @Path("/{id}/ranking.csv")
    @Produces(CSV)
    public Response ranking(UUID id, @RestQuery String lang) {
        Report report = get(id);
        return download(report, "ranking", Csv.of(lang).ranking(report));
    }

    @GET
    @Path("/{id}/answers.csv")
    @Produces(CSV)
    public Response answers(UUID id, @RestQuery String lang) {
        Report report = get(id);
        return download(report, "answers", Csv.of(lang).answers(report));
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public void delete(UUID id) {
        find(id).delete();
    }

    private static Response download(Report report, String what, String csv) {
        String name = "blurtzy-" + report.startedAt().atZone(ZoneOffset.UTC).toLocalDate() + "-" + what + ".csv";
        return Response.ok(csv).header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + name + "\"").build();
    }

    private static GameResult find(UUID id) {
        GameResult result = GameResult.findById(id);
        if (result == null) {
            throw new NotFoundException();
        }
        return result;
    }
}
