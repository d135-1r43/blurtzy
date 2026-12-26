package com.blurtzy.game;

import io.quarkus.websockets.next.OnClose;
import io.quarkus.websockets.next.OnError;
import io.quarkus.websockets.next.OnOpen;
import io.quarkus.websockets.next.OnTextMessage;
import io.quarkus.websockets.next.PathParam;
import io.quarkus.websockets.next.WebSocket;
import io.quarkus.websockets.next.WebSocketConnection;
import jakarta.inject.Inject;

@WebSocket(path = "/ws/{code}")
public class GameSocket {

    @Inject
    GameRegistry games;

    @OnOpen
    void open(WebSocketConnection connection, @PathParam String code) {
        if (games.find(code) == null) {
            Game.error(connection, "no-room", "No room called " + code + ". Check the code on the big screen.");
        }
    }

    @OnTextMessage
    void message(ClientMessage message, WebSocketConnection connection, @PathParam String code) {
        Game game = games.find(code);
        if (game != null) {
            game.handle(connection, message);
        }
    }

    @OnClose
    void close(WebSocketConnection connection, @PathParam String code) {
        Game game = games.find(code);
        if (game != null) {
            game.closed(connection);
        }
    }

    @OnError
    void error(Exception e, WebSocketConnection connection) {
        Game.error(connection, "bad-message", "That message made no sense to the server.");
    }
}
