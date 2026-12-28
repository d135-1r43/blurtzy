package com.blurtzy.agreement;

import java.time.Duration;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Optional;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import com.blurtzy.agreement.AgreementResource.Signed;

import io.quarkus.mailer.Mail;
import io.quarkus.mailer.reactive.ReactiveMailer;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.inject.Inject;

/** Tells the operator, who is the other party, that someone concluded an agreement. */
@ApplicationScoped
public class AgreementNotice {

    private static final Logger LOG = Logger.getLogger(AgreementNotice.class);
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("dd.MM.yyyy, HH:mm").withZone(ZoneId.of("Europe/Berlin"));

    /** Without an address, no mail is sent. */
    @ConfigProperty(name = "blurtzy.operator-mail")
    Optional<String> operator;

    @Inject
    ReactiveMailer mailer;

    /**
     * Only once the agreement is really stored, and without making its author wait. A mail that fails does not undo it.
     * The mail leaves out who signed, because it passes through the mail provider and stays in the operator's mailbox.
     */
    void send(@Observes(during = TransactionPhase.AFTER_SUCCESS) Signed a) {
        if (operator.isEmpty()) {
            return;
        }
        mailer.send(Mail.withText(operator.get(), "Blurtzy: neuer AVV abgeschlossen", """
                Für Blurtzy wurde ein Vertrag zur Auftragsverarbeitung abgeschlossen.

                Schule oder Einrichtung: %s
                Fassung: %s
                Zeitpunkt: %s Uhr
                Vertragsnummer: %s

                Ansprechpartner und Anschrift stehen in der Datenbank, Tabelle "agreement".
                """.formatted(a.party(), a.version(), WHEN.format(a.signedAt()), a.id())))
                .onFailure().retry().withBackOff(Duration.ofSeconds(5)).atMost(3)
                .subscribe().with(
                        sent -> LOG.infof("Told the operator about agreement %s", a.id()),
                        failure -> LOG.errorf(failure, "Could not tell the operator about agreement %s", a.id()));
    }
}
