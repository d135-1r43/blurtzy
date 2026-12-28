package com.blurtzy.game;

import java.net.Inet4Address;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.util.Comparator;
import java.util.Optional;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.resteasy.reactive.ResponseStatus;

import com.blurtzy.quiz.Quiz;
import com.blurtzy.quiz.Question;
import com.blurtzy.quiz.Wording;

import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.Response.Status;
import jakarta.ws.rs.core.UriInfo;

@Path("/api/games")
public class GameResource {

    @Inject
    GameRegistry games;

    @ConfigProperty(name = "blurtzy.public-url")
    Optional<String> publicUrl;

    public record Open(@NotNull Long quizId) {
    }

    public record Opened(String code, String hostKey, String joinBase) {
    }

    public record Exists(boolean exists) {
    }

    @POST
    @Authenticated
    @ResponseStatus(201)
    public Opened open(@Valid @NotNull Open request, @Context UriInfo uri, @Context HttpHeaders headers) {
        Quiz quiz = Quiz.findById(request.quizId());
        if (quiz == null) {
            throw new NotFoundException();
        }
        if (!quiz.ready()) {
            throw new ClientErrorException("This quiz still has incomplete questions", Status.CONFLICT);
        }
        Game game = games.open(quiz.owner, quiz.id, quiz.displayTitle(Wording.of(headers)),
                quiz.questions.stream().map(Question::tidy).toList());
        return new Opened(game.code, game.hostKey, joinBase(uri));
    }

    @GET
    @Path("/{code}")
    public Exists exists(String code) {
        return new Exists(games.find(code) != null);
    }

    /** Phones can't open "localhost", so a host on localhost gets this machine's LAN address instead. */
    private String joinBase(UriInfo uri) {
        if (publicUrl.isPresent()) {
            return publicUrl.get().replaceAll("/+$", "");
        }
        String name = uri.getBaseUri().getHost();
        boolean local = "localhost".equals(name) || "127.0.0.1".equals(name);
        String host = local ? lanAddress().orElse(name) : name;
        int port = uri.getBaseUri().getPort();
        return uri.getBaseUri().getScheme() + "://" + host + (port > 0 ? ":" + port : "");
    }

    private static Optional<String> lanAddress() {
        try {
            return NetworkInterface.networkInterfaces()
                    .filter(GameResource::usable)
                    .sorted(Comparator.comparingInt(NetworkInterface::getIndex))
                    .flatMap(NetworkInterface::inetAddresses)
                    .filter(a -> a instanceof Inet4Address && a.isSiteLocalAddress())
                    .map(a -> a.getHostAddress())
                    .findFirst();
        } catch (SocketException e) {
            return Optional.empty();
        }
    }

    private static boolean usable(NetworkInterface n) {
        try {
            return n.isUp() && !n.isLoopback() && !n.isPointToPoint() && !n.isVirtual()
                    && !n.getName().startsWith("bridge") && !n.getName().startsWith("docker");
        } catch (SocketException e) {
            return false;
        }
    }
}
