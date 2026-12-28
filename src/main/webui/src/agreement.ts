import type { Agreement } from './api';
import clauses from './avv-clauses.json';

/**
 * The data processing agreement (Auftragsverarbeitungsvertrag) of blurtzy.com, in German because that is the binding text.
 * The clauses are the official ones of Decision (EU) 2021/915 and must not be edited. Only the annexes are ours.
 *
 * People have agreed to this text, so do not change it after a release: raise VERSION here and in AgreementResource.java,
 * and keep the old text for those who agreed to it.
 */
export const VERSION = '1.2';
export const SOURCE = 'https://eur-lex.europa.eu/eli/dec_impl/2021/915/oj?locale=de';

export interface Clause { kind: 'section' | 'clause' | 'part' | 'text'; text: string; label?: string }
export const CLAUSES = clauses as Clause[];

export interface Annex { title: string; parts: { title: string; text?: string; list?: string[] }[] }

const BLANK = '…';

/** Annex I needs the school's details, which are blank until someone has filled them in. */
export const annexes = (a?: Agreement): Annex[] => [
  {
    title: 'Anhang I – Liste der Parteien',
    parts: [
      {
        title: 'Verantwortlicher',
        text: a
          ? `${a.party}\n${a.address}\nKontaktperson: ${a.name}, ${a.position}, ${a.email}`
          : `Name: ${BLANK}\nAnschrift: ${BLANK}\nKontaktperson (Name, Funktion, E-Mail): ${BLANK}`,
      },
      {
        title: 'Auftragsverarbeiter',
        text: 'Markus Herhoffer\nScheyerer Str. 50\n85276 Pfaffenhofen a. d. Ilm\nKontaktperson: Markus Herhoffer, Betreiber von Blurtzy, markus@herhoffer.net\nEin Datenschutzbeauftragter ist nicht benannt.',
      },
    ],
  },
  {
    title: 'Anhang II – Beschreibung der Verarbeitung',
    parts: [
      { title: 'Kategorien betroffener Personen', list: ['Mitspielende, in der Regel Schülerinnen und Schüler, auch Minderjährige', 'Lehrkräfte und andere Beschäftigte des Verantwortlichen, die Quizze anlegen und Spiele leiten'] },
      {
        title: 'Kategorien personenbezogener Daten',
        list: [
          'Mitspielende: der selbst gewählte Spielname, das selbst gestaltete Wesen, Antworten, Antwortzeiten, Höhe des Einsatzes, Punkte und Rang',
          'Kontoinhaber: Benutzername, E-Mail-Adresse, Passwort als Hash, Quizze, Zeitpunkte der Spiele',
          'Alle: technisch notwendige Verbindungsdaten, vor allem die IP-Adresse',
        ],
      },
      { title: 'Sensible Daten', text: 'Keine. Der Verantwortliche gibt keine sensiblen Daten in Quizze ein und fragt keine ab.' },
      { title: 'Art der Verarbeitung', text: 'Erheben, Speichern, Anzeigen, Auswerten, Bereitstellen zum Herunterladen und Löschen im Rahmen des Online-Dienstes blurtzy.com. Verbindet eine Kontoinhaberin oder ein Kontoinhaber einen KI-Assistenten mit dem Konto, geschieht das auf Weisung des Verantwortlichen. Der Anbieter des Assistenten ist kein Unterauftragsverarbeiter des Auftragsverarbeiters.' },
      { title: 'Zwecke', text: 'Durchführung von Live-Quizzen und Auswertung der Ergebnisse für den Unterricht oder die Veranstaltung des Verantwortlichen. Eine Nutzung zu eigenen Zwecken des Auftragsverarbeiters, etwa für Werbung, findet nicht statt.' },
      {
        title: 'Dauer der Verarbeitung',
        text: 'Solange das Konto besteht, zu dem dieser Vertrag geschlossen wurde. Auswertungen werden 12 Monate nach dem Spiel automatisch gelöscht, auf Wunsch früher. Der Vertrag endet mit der Löschung des Kontos. Dabei werden alle Daten des Kontos aus der Anwendung gelöscht; die Löschung bestätigt der Auftragsverarbeiter auf Anfrage. In den Sicherungen bleiben gelöschte Daten noch enthalten, bis diese überschrieben sind. Aufbewahrt werden jeweils die letzten sieben täglichen Sicherungen, in der Regel also sieben Tage.',
      },
      { title: 'Unterauftragsverarbeiter', text: 'Gegenstand, Art und Dauer der Verarbeitung durch Unterauftragsverarbeiter stehen in Anhang IV.' },
    ],
  },
  {
    title: 'Anhang III – Technische und organisatorische Maßnahmen',
    parts: [
      { title: 'Verschlüsselung und Schutz bei der Übermittlung', list: ['Die Anwendung ist nur verschlüsselt über HTTPS (TLS) erreichbar. Unverschlüsselte Aufrufe werden umgeleitet.', 'Passwörter werden nur als Hash mit Argon2id gespeichert.', 'Anmeldedaten liegen im Browser nur in einem verschlüsselten Cookie, auf das Skripte keinen Zugriff haben.'] },
      { title: 'Identifizierung und Autorisierung', list: ['Wer Quizze oder Auswertungen sehen will, muss sich anmelden. Passwörter brauchen mindestens 10 Zeichen, wiederholte Fehlversuche führen zu Wartezeiten.', 'Jede Datenbankabfrage zu Quizzen und Auswertungen ist auf das angemeldete Konto beschränkt. Es gibt keine Freigabe an andere Konten.', 'Die Geräte der Mitspielenden erhalten nur den eigenen Stand und die laufende Frage. Der Bildschirm der Spielleitung, der meist für alle sichtbar ist, erhält Spielnamen, Punkte und nach Ende der Antwortzeit auch die gewählten Antworten.'] },
      { title: 'Schutz des Servers', list: ['Datenbank und Verwaltungsoberfläche der Anmeldung sind aus dem Internet nicht erreichbar.', 'Anwendung und Anmeldung nutzen getrennte Datenbanken mit eigenen Zugangsdaten.', 'Die physische Sicherheit der Rechenzentren in Deutschland stellt der Unterauftragsverarbeiter sicher.'] },
      { title: 'Verfügbarkeit und Wiederherstellung', list: ['Die Datenbank wird täglich gesichert. Die letzten sieben Sicherungen liegen auf dem Server und zusätzlich räumlich getrennt bei einem zweiten Anbieter in Frankfurt am Main (Anhang IV).', 'Die Sicherungen werden verschlüsselt übertragen. Die Sicherungsdateien selbst sind nicht zusätzlich verschlüsselt.'] },
      { title: 'Datenminimierung', list: ['Mitspielende brauchen kein Konto und keine E-Mail-Adresse, ein Fantasiename genügt.', 'Es gibt keine Werbung, kein Tracking, keine Analysedienste und keine Inhalte von Dritten.'] },
      { title: 'Begrenzte Speicherung, Löschung und Übertragbarkeit', list: ['Auswertungen werden nach 12 Monaten automatisch gelöscht.', 'Der Verantwortliche kann einzelne Auswertungen, Quizze und das ganze Konto jederzeit selbst löschen.', 'Auswertungen lassen sich als CSV-Datei herunterladen.'] },
      { title: 'Überprüfung', list: ['Automatische Tests prüfen vor jeder Veröffentlichung unter anderem die Trennung der Konten und das Löschen.', 'Der Quelltext ist öffentlich und kann vom Verantwortlichen geprüft werden: https://github.com/d135-1r43/blurtzy'] },
      { title: 'Unterstützung des Verantwortlichen (Klauseln 8 und 9)', list: ['Anfragen betroffener Personen und Verletzungen des Schutzes personenbezogener Daten meldet der Auftragsverarbeiter unverzüglich an die in Anhang I genannte E-Mail-Adresse.', 'Auf Anfrage hilft der Auftragsverarbeiter, einzelne Mitspielende in Auswertungen zu finden, Angaben zu berichtigen oder zu löschen, und liefert Angaben für eine Datenschutz-Folgenabschätzung.'] },
    ],
  },
  {
    title: 'Anhang IV – Liste der Unterauftragsverarbeiter',
    parts: [
      { title: 'Hetzner Online GmbH', text: 'Industriestr. 25, 91710 Gunzenhausen, Deutschland\nGegenstand und Art: Betrieb des Servers mit Anwendung und Datenbank in einem Rechenzentrum in Deutschland\nDauer: solange dieser Vertrag besteht' },
      { title: 'DigitalOcean, LLC', text: '105 Edgeview Drive, Suite 425, Broomfield, CO 80021, USA\nGegenstand und Art: Speicherung der täglichen Sicherungen der Datenbank im Objektspeicher am Standort Frankfurt am Main (FRA1)\nDauer: jeweils die letzten sieben täglichen Sicherungen\nÜbermittlung in ein Drittland: Speicherort ist Deutschland, ein Zugriff aus den USA ist aber nicht ausgeschlossen. Der Verantwortliche weist diese Verarbeitung an. Grundlage ist nach Angaben des Anbieters seine Zertifizierung nach dem EU-US-Datenschutzrahmen (Art. 45 DSGVO), ersatzweise die Standardvertragsklauseln nach dem Durchführungsbeschluss (EU) 2021/914 (Art. 46 DSGVO).' },
      { title: 'Plus Five Five, Inc. (Resend)', text: '2261 Market Street #5039, San Francisco, CA 94114, USA\nGegenstand und Art: Versand von E-Mails an Kontoinhaber zur Bestätigung des Kontos und zum Zurücksetzen des Passworts. Verarbeitet werden E-Mail-Adresse, Inhalt der E-Mail und Versanddaten, keine Daten von Mitspielenden.\nDauer: 30 Tage nach dem Versand\nÜbermittlung in ein Drittland: Die Daten werden in den USA gespeichert. Der Verantwortliche weist diese Verarbeitung an. Grundlage sind nach Angaben des Anbieters seine Teilnahme am EU-US-Datenschutzrahmen (Art. 45 DSGVO) und die Standardvertragsklauseln nach dem Durchführungsbeschluss (EU) 2021/914 (Art. 46 DSGVO).\nWeitere Dienstleister des Anbieters: https://resend.com/legal/subprocessors' },
    ],
  },
];
