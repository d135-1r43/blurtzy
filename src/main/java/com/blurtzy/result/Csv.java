package com.blurtzy.result;

import java.text.DecimalFormatSymbols;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import com.blurtzy.result.Participant.Answer;
import com.blurtzy.result.Report.Person;
import com.blurtzy.result.Report.QuestionStats;

/** Writes a report the way spreadsheets of that language open it: German ones expect semicolons and decimal commas. */
enum Csv {
    EN(',', Locale.ENGLISH,
            List.of("Rank", "Name", "Points", "Right", "Wrong", "No answer", "Right %"),
            List.of("Question no.", "Question", "Name", "Answer", "Result", "Right answers", "Stake", "Seconds", "Points"),
            "right", "wrong", "no answer"),
    DE(';', Locale.GERMAN,
            List.of("Platz", "Name", "Punkte", "Richtig", "Falsch", "Keine Antwort", "Richtig %"),
            List.of("Frage Nr.", "Frage", "Name", "Antwort", "Ergebnis", "Richtige Antworten", "Einsatz", "Sekunden", "Punkte"),
            "richtig", "falsch", "keine Antwort");

    /** Without it, Excel shows umlauts as garbage. */
    private static final String BOM = "\uFEFF";
    private static final double[] STAKES = { 1, 1.5, 2 };

    private final char separator;
    private final DecimalFormatSymbols symbols;
    private final List<String> rankingHead;
    private final List<String> answersHead;
    private final String right;
    private final String wrong;
    private final String none;

    Csv(char separator, Locale locale, List<String> rankingHead, List<String> answersHead, String right, String wrong, String none) {
        this.separator = separator;
        this.symbols = DecimalFormatSymbols.getInstance(locale);
        this.rankingHead = rankingHead;
        this.answersHead = answersHead;
        this.right = right;
        this.wrong = wrong;
        this.none = none;
    }

    static Csv of(String language) {
        return "de".equals(language) ? DE : EN;
    }

    /** One row per person, with one column per question at the end. */
    String ranking(Report report) {
        StringBuilder csv = new StringBuilder(BOM);
        List<Object> head = new ArrayList<>(rankingHead);
        report.questions().forEach(q -> head.add(q.number() + ". " + q.text()));
        row(csv, head);
        for (Person p : report.ranking()) {
            List<Object> cells = new ArrayList<>(List.of(p.rank(), p.name(), p.score(), p.right(), p.wrong(), p.unanswered(), p.rightPercent()));
            p.answers().forEach(a -> cells.add(a == null ? "" : result(a)));
            row(csv, cells);
        }
        return csv.toString();
    }

    /** One row per person and question, for pivot tables and statistics. */
    String answers(Report report) {
        StringBuilder csv = new StringBuilder(BOM);
        row(csv, answersHead);
        for (QuestionStats q : report.questions()) {
            String solution = String.join(" / ", q.correct().stream().map(q.answers()::get).toList());
            for (Person p : report.ranking()) {
                Answer a = p.answers().get(q.number() - 1);
                if (a != null) {
                    row(csv, List.of(q.number(), q.text(), p.name(), a.given() ? q.answers().get(a.choice()) : "", result(a), solution,
                            a.given() ? STAKES[a.power()] : "", a.given() ? Math.round(a.ms() / 100.0) / 10.0 : "", a.gain()));
                }
            }
        }
        return csv.toString();
    }

    private String result(Answer a) {
        return a.right() ? right : a.given() ? wrong : none;
    }

    private void row(StringBuilder csv, List<?> cells) {
        for (int i = 0; i < cells.size(); i++) {
            if (i > 0) {
                csv.append(separator);
            }
            csv.append(cell(cells.get(i)));
        }
        csv.append("\r\n");
    }

    private String cell(Object value) {
        if (value instanceof Double number) {
            return number.toString().replace('.', symbols.getDecimalSeparator());
        }
        if (value instanceof Number number) {
            return number.toString();
        }
        String text = value.toString();
        // Anyone can pick a name like =HYPERLINK(...), and spreadsheets would run it.
        if (!text.isEmpty() && "=+-@\t\r".indexOf(text.charAt(0)) >= 0) {
            text = "'" + text;
        }
        boolean quote = text.chars().anyMatch(c -> c == separator || c == '"' || c == '\n' || c == '\r');
        return quote ? '"' + text.replace("\"", "\"\"") + '"' : text;
    }
}
