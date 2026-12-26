package com.blurtzy.game;

/**
 * Speed earns points, and holding the answer longer inflates the stake:
 * a bigger blurt wins more when right and costs points when wrong.
 */
public final class Scoring {

    public static final int MAX_POWER = 2;
    private static final double[] MULTIPLIER = { 1.0, 1.5, 2.0 };
    private static final int[] PENALTY = { 0, 250, 500 };
    private static final int FIZZ_STEP = 100;
    private static final int FIZZ_CAP = 500;

    private Scoring() {
    }

    /** @param speed 1 = answered instantly, 0 = answered at the buzzer */
    public static int gain(boolean correct, double speed, int power, int streakBefore, boolean doublePoints) {
        int p = Math.clamp(power, 0, MAX_POWER);
        int stage = doublePoints ? 2 : 1;
        if (!correct) {
            return -PENALTY[p] * stage;
        }
        double base = 400 + 600 * Math.clamp(speed, 0.0, 1.0);
        int fizz = Math.min(FIZZ_CAP, streakBefore * FIZZ_STEP);
        return ((int) Math.round(base * MULTIPLIER[p]) + fizz) * stage;
    }
}
