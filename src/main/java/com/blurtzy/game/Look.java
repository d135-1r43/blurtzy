package com.blurtzy.game;

/** Which creature a player picked. The frontend owns what the numbers look like. */
public record Look(int body, int color, int face) {

    static Look sane(Look look) {
        return look == null ? new Look(0, 0, 0)
                : new Look(Math.clamp(look.body, 0, 5), Math.clamp(look.color, 0, 7), Math.clamp(look.face, 0, 5));
    }
}
