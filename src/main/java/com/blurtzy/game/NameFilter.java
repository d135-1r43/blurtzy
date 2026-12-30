package com.blurtzy.game;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Keeps rude names off the big screen. The words are in {@code rude-words.txt}. It also sees through the usual
 * disguises, but not all of them: the host can still pop a player out of the room.
 */
final class NameFilter {

    /** Matches a rude word at the start of what it is given. */
    private static final Pattern ANYWHERE;
    /** Matches one whole word of a name. */
    private static final Pattern WORD;

    static {
        List<String> anywhere = new ArrayList<>();
        List<String> word = new ArrayList<>();
        for (String line : words()) {
            String letters = pattern(line.replace("*", ""));
            if (line.startsWith("*")) {
                anywhere.add(letters);
                word.add(".*" + letters + ".*");
            } else {
                word.add(line.endsWith("*") ? letters + ".*" : letters);
            }
        }
        ANYWHERE = Pattern.compile(String.join("|", anywhere));
        WORD = Pattern.compile(String.join("|", word));
    }

    private NameFilter() {
    }

    static boolean isRude(String name) {
        // Both, because capitals can start a word (BigFoot) or mean nothing (bIgFoOt)
        return readings(name).stream().anyMatch(NameFilter::hasRudeWord)
                || readings(name.replaceAll("(?<=\\p{Ll})(?=\\p{Lu})", " ")).stream().anyMatch(NameFilter::hasRudeWord);
    }

    private static boolean hasRudeWord(String text) {
        // "f u c k" is one word, but "Ana L" stays two
        String joined = text.replaceAll("(?<![a-z*])([a-z*])[^a-z*]+(?=[a-z*](?![a-z*]))", "$1");
        String[] words = joined.split("[^a-z*]+");
        for (int i = 0; i < words.length; i++) {
            // Split-up words must begin where a word begins, or "Push it" would be rude
            if (WORD.matcher(words[i]).matches()
                    || ANYWHERE.matcher(String.join("", List.of(words).subList(i, words.length))).lookingAt()) {
                return true;
            }
        }
        return false;
    }

    /** What the name may stand for in plain letters: umlauts as ae or a, digits as letters or as mere decoration. */
    private static List<String> readings(String name) {
        String lower = Normalizer.normalize(name, Normalizer.Form.NFKC).toLowerCase(Locale.ROOT).replace("ß", "ss");
        String german = lower.replace("ä", "ae").replace("ö", "oe").replace("ü", "ue");
        List<String> readings = new ArrayList<>();
        for (String spelling : List.of(lower, german)) {
            String plain = latin(Normalizer.normalize(spelling, Normalizer.Form.NFD).replaceAll("\\p{M}", ""));
            readings.add(plain);
            String letters = swap(plain, "034578@$€", "oeastbase");
            readings.add(swap(letters, "1!|", "iii"));
            readings.add(swap(letters, "1!|", "lll"));
        }
        return readings;
    }

    /** Cyrillic letters that look like Latin ones. */
    private static String latin(String text) {
        return swap(text, "аеорсхукі", "aeopcxyki");
    }

    private static String swap(String text, String from, String to) {
        for (int i = 0; i < from.length(); i++) {
            text = text.replace(from.charAt(i), to.charAt(i));
        }
        return text;
    }

    /** Every letter may be repeated, and a star may hide a vowel. */
    private static String pattern(String word) {
        return word.chars().mapToObj(c -> "aeiou".indexOf(c) < 0 ? (char) c + "+" : "[" + (char) c + "*]+")
                .collect(Collectors.joining());
    }

    private static List<String> words() {
        try (var in = NameFilter.class.getResourceAsStream("/rude-words.txt")) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8).lines().map(String::strip)
                    .filter(line -> !line.isEmpty() && !line.startsWith("#")).toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
