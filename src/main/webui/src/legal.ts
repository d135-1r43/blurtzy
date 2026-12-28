import type { Lang } from './i18n';

/**
 * The legal notice and privacy policy of blurtzy.com. They name its operator and describe its server, so
 * other installations must not show them: whoever runs one needs their own. See "Legal pages" in README.md.
 */
export const SHOW_LEGAL = ['blurtzy.com', 'localhost', '127.0.0.1'].includes(location.hostname);

export interface Section { title: string; text: string[]; list?: string[] }
export interface LegalText { title: string; intro?: string; sections: Section[] }

const ADDRESS = 'Markus Herhoffer\nScheyerer Str. 50\n85276 Pfaffenhofen a. d. Ilm';
const MAIL = 'markus@herhoffer.net';

export const LEGAL: Record<'imprint' | 'privacy', Record<Lang, LegalText>> = {
  imprint: {
    de: {
      title: 'Impressum',
      sections: [
        { title: 'Angaben gemäß § 5 DDG', text: [`${ADDRESS}\nDeutschland`] },
        { title: 'Kontakt', text: [`E-Mail: ${MAIL}\nWeb: https://herhoffer.net`] },
        { title: 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV', text: ['Markus Herhoffer, Anschrift wie oben'] },
        { title: 'Art des Angebots', text: ['Blurtzy ist ein privates, nicht-kommerzielles Open-Source-Projekt. Die Nutzung ist kostenlos. Der Quelltext steht unter der MIT-Lizenz: https://github.com/d135-1r43/blurtzy'] },
        {
          title: 'Haftung für Inhalte',
          text: [
            'Als Diensteanbieter bin ich für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Quizze und Spielernamen geben die Nutzerinnen und Nutzer selbst ein. Ich bin nicht verpflichtet, solche fremden Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen.',
            'Verpflichtungen zur Entfernung oder Sperrung von Informationen nach den allgemeinen Gesetzen bleiben unberührt. Sobald ich von einer konkreten Rechtsverletzung erfahre, entferne ich die Inhalte umgehend. Hinweise bitte an die oben genannte E-Mail-Adresse.',
          ],
        },
        { title: 'Haftung für Links', text: ['Dieses Angebot enthält Links zu externen Websites, auf deren Inhalte ich keinen Einfluss habe. Für sie ist stets der jeweilige Anbieter verantwortlich. Bei Bekanntwerden von Rechtsverletzungen entferne ich derartige Links umgehend.'] },
        { title: 'Verbraucherstreitbeilegung', text: ['Ich bin nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.'] },
      ],
    },
    en: {
      title: 'Legal notice',
      intro: 'This notice is required by German law. The German version is the binding one.',
      sections: [
        { title: 'Information according to § 5 DDG', text: [`${ADDRESS}\nGermany`] },
        { title: 'Contact', text: [`Email: ${MAIL}\nWeb: https://herhoffer.net`] },
        { title: 'Responsible for the content according to § 18 (2) MStV', text: ['Markus Herhoffer, address as above'] },
        { title: 'About this service', text: ['Blurtzy is a private, non-commercial open source project. It is free to use. The source code is available under the MIT License: https://github.com/d135-1r43/blurtzy'] },
        {
          title: 'Liability for content',
          text: [
            'As the provider I am responsible for my own content on these pages under general law. Quizzes and player names are entered by the users themselves. I am not obliged to monitor such third-party information or to look for signs of unlawful activity.',
            'Obligations to remove or block information under general law remain unaffected. As soon as I learn of a specific infringement, I remove the content without delay. Please report it to the email address above.',
          ],
        },
        { title: 'Liability for links', text: ['This service links to external websites whose content I cannot influence. Their respective providers are responsible for them. If I learn of an infringement, I remove the link without delay.'] },
        { title: 'Consumer dispute resolution', text: ['I am neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.'] },
      ],
    },
  },

  privacy: {
    de: {
      title: 'Datenschutzerklärung',
      intro: 'Kurz gesagt: keine Werbung, kein Tracking, keine Analyse. Wer mitspielt, braucht kein Konto, und ein Fantasiename genügt.',
      sections: [
        { title: 'Verantwortlicher', text: [`${ADDRESS}\nE-Mail: ${MAIL}`] },
        {
          title: 'Wenn du die Seite aufrufst',
          text: [
            'Dein Browser überträgt technisch notwendige Verbindungsdaten, vor allem deine IP-Adresse, die aufgerufene Adresse, den Zeitpunkt und die Browserkennung. Ohne sie lässt sich die Seite nicht ausliefern. Bei Fehlern und fehlgeschlagenen Anmeldungen können sie in technischen Protokollen stehen, um Störungen und Angriffe zu erkennen.',
            'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; das berechtigte Interesse ist ein sicherer und zuverlässiger Betrieb. Schriften, Bilder und Töne kommen vom selben Server. Es werden keine Inhalte von Dritten nachgeladen.',
          ],
        },
        {
          title: 'Wenn du mitspielst',
          text: [
            'Verarbeitet werden der Name, den du eintippst, dein Wesen, deine Antworten, wie lange du gebraucht hast, wie viel du riskiert hast, und deine Punkte. Name, Wesen und Punkte sehen alle im Raum auf dem großen Bildschirm. Nimm am besten einen Fantasienamen, vor allem, wenn du noch nicht volljährig bist.',
            'Nach dem Spiel sieht der Gastgeber eine Auswertung mit Namen, Antworten, Antwortzeiten und Punkten. Sie wird spätestens 12 Monate nach dem Spiel automatisch gelöscht, oder früher, wenn der Gastgeber sie oder sein Konto löscht. Der laufende Raum selbst liegt nur im Arbeitsspeicher und verschwindet, wenn er etwa zwei Stunden nicht benutzt wurde.',
            'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; das berechtigte Interesse ist, das Spiel durchzuführen und auszuwerten. Setzt eine Schule oder eine andere Einrichtung Blurtzy mit einem Vertrag zur Auftragsverarbeitung ein, ist sie der Verantwortliche und ich verarbeite die Daten nur in ihrem Auftrag. Rechtsgrundlage und Ansprechpartner nennt dir dann die Einrichtung. Den Vertrag findest du unter https://blurtzy.com/avv',
          ],
        },
        {
          title: 'Wenn du ein Konto hast',
          text: [
            'Gespeichert werden Benutzername, E-Mail-Adresse, dein Passwort als Hash, deine Quizze und die Auswertungen deiner Spiele. Die E-Mail-Adresse dient dazu, dein Konto zu bestätigen und dein Passwort zurückzusetzen. Werbung bekommst du nicht.',
            'Schließt du für deine Schule oder Einrichtung einen Vertrag zur Auftragsverarbeitung ab, werden außerdem deren Name und Anschrift sowie dein Name, deine Funktion und die angegebene E-Mail-Adresse gespeichert, bis das Konto gelöscht wird.',
            `Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO. Die Daten bleiben gespeichert, bis du sie löschst, Auswertungen höchstens 12 Monate. Dein Konto mit allen Quizzen und Auswertungen löschst du selbst: Klick nach dem Anmelden oben rechts auf deinen Benutzernamen. Wenn das nicht klappt, schreib an ${MAIL}.`,
          ],
        },
        {
          title: 'Wenn du einen KI-Assistenten verbindest',
          text: ['Das passiert nur, wenn du es selbst einrichtest und erlaubst. Dein Assistent kann dann deine Quizze und Auswertungen lesen, auch die Namen der Mitspielenden, und der Anbieter des Assistenten verarbeitet diese Daten nach seinen eigenen Bedingungen, möglicherweise außerhalb der EU. Rechtsgrundlage für die Weitergabe ist Art. 6 Abs. 1 lit. b DSGVO.'],
        },
        {
          title: 'Cookies und Speicher im Browser',
          text: ['Blurtzy nutzt nur, was für den Betrieb unbedingt erforderlich ist. Eine Einwilligung ist dafür nach § 25 Abs. 2 Nr. 2 TDDDG nicht nötig, deshalb gibt es kein Cookie-Banner.'],
          list: [
            'Cookies für die Anmeldung: Sie entstehen erst, wenn du dich anmeldest oder registrierst, und halten dich angemeldet.',
            'Lokaler Speicher: deine Sprache, ob der Ton aus ist, ob du angemeldet bist, und dein Platz im Raum, damit du nach einem Neuladen weiterspielen kannst. Gastgeber speichern dort auch den Schlüssel zu ihrem Raum. Diese Einträge bleiben, bis du sie im Browser löschst.',
          ],
        },
        {
          title: 'Wer die Daten bekommt',
          text: ['Der Server läuft bei der Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, Deutschland. Hetzner verarbeitet die Daten in meinem Auftrag.', 'Die Datenbank wird täglich gesichert. Die letzten sieben Sicherungen liegen auf dem Server und bei der DigitalOcean, LLC, 105 Edgeview Drive, Suite 425, Broomfield, CO 80021, USA, die sie in meinem Auftrag in Frankfurt am Main speichert. Gelöschte Daten sind deshalb noch etwa sieben Tage in Sicherungen enthalten. Ein Zugriff aus den USA ist nicht ausgeschlossen; DigitalOcean ist nach eigenen Angaben nach dem EU-US-Datenschutzrahmen zertifiziert (Art. 45 DSGVO), ersatzweise gelten die Standardvertragsklauseln der EU-Kommission (Art. 46 DSGVO).', 'E-Mails zur Bestätigung deines Kontos und zum Zurücksetzen des Passworts verschickt in meinem Auftrag der Dienst Resend der Plus Five Five, Inc., 2261 Market Street #5039, San Francisco, CA 94114, USA. Deine E-Mail-Adresse, der Inhalt der E-Mail und die Versanddaten werden dafür in den USA gespeichert und nach 30 Tagen gelöscht. Resend nimmt nach eigenen Angaben am EU-US-Datenschutzrahmen teil (Art. 45 DSGVO), außerdem gelten die Standardvertragsklauseln der EU-Kommission (Art. 46 DSGVO). Mitspielende ohne Konto betrifft das nicht.', 'Abgesehen von KI-Assistenten, die du selbst verbindest, gebe ich keine Daten weiter, es sei denn, ich bin gesetzlich dazu verpflichtet.'],
        },
        {
          title: 'Deine Rechte',
          text: [
            `Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit (Art. 15 bis 20 DSGVO). Schreib dafür an ${MAIL}. Hast du ohne Konto mitgespielt, nenn bitte den Spielnamen, den Zeitpunkt und den Gastgeber, sonst lässt sich dein Eintrag nicht finden.`,
            'Widerspruchsrecht: Gegen jede Verarbeitung, die auf Art. 6 Abs. 1 lit. f DSGVO beruht, kannst du aus Gründen, die sich aus deiner besonderen Situation ergeben, jederzeit Widerspruch einlegen (Art. 21 DSGVO).',
            'Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren. Zuständig ist das Bayerische Landesamt für Datenschutzaufsicht: https://www.lda.bayern.de',
            'Angaben sind freiwillig. Ohne Namen kannst du aber nicht mitspielen, und ohne E-Mail-Adresse kein Konto anlegen. Eine automatisierte Entscheidungsfindung im Sinne von Art. 22 DSGVO findet nicht statt.',
          ],
        },
        { title: 'Stand', text: ['Dezember 2026'] },
      ],
    },
    en: {
      title: 'Privacy policy',
      intro: 'In short: no ads, no tracking, no analytics. Players need no account, and a made-up name is enough.',
      sections: [
        { title: 'Controller', text: [`${ADDRESS}\nGermany\nEmail: ${MAIL}`] },
        {
          title: 'When you open the site',
          text: [
            'Your browser sends connection data that is technically necessary, above all your IP address, the address you open, the time and your browser’s identification. The site cannot be delivered without it. After errors and failed sign-ins it may appear in technical logs, which help to spot faults and attacks.',
            'The legal basis is Art. 6 (1) (f) GDPR; the legitimate interest is a secure and reliable service. Fonts, images and sounds come from the same server. Nothing is loaded from third parties.',
          ],
        },
        {
          title: 'When you play',
          text: [
            'Blurtzy processes the name you type, your creature, your answers, how long you took, how much you risked, and your score. Everyone in the room sees name, creature and score on the big screen. A made-up name is best, especially if you are under 18.',
            'After the game the host sees results with names, answers, answer times and scores. They are deleted automatically 12 months after the game at the latest, or earlier if the host deletes them or their account. The running room itself only lives in memory and disappears after about two hours without use.',
            'The legal basis is Art. 6 (1) (f) GDPR; the legitimate interest is running the game and showing how it went. If a school or another organisation uses Blurtzy with a data processing agreement, it is the controller and I only process the data on its behalf. It can then tell you the legal basis and whom to contact. The agreement is at https://blurtzy.com/avv',
          ],
        },
        {
          title: 'When you have an account',
          text: [
            'Blurtzy stores your username, email address, your password as a hash, your quizzes and the results of your games. The email address is used to confirm your account and to reset your password. You will not get any advertising.',
            'If you conclude a data processing agreement for your school or organisation, its name and address and your name, position and the email address you enter are stored as well, until the account is deleted.',
            `The legal basis is Art. 6 (1) (b) GDPR. The data is kept until you delete it, results for 12 months at most. You can delete your account with all quizzes and results yourself: after logging in, click your username at the top right. If that does not work, write to ${MAIL}.`,
          ],
        },
        {
          title: 'When you connect an AI assistant',
          text: ['This only happens if you set it up and allow it yourself. Your assistant can then read your quizzes and results, including the players’ names, and its provider processes this data under its own terms, possibly outside the EU. The legal basis for passing it on is Art. 6 (1) (b) GDPR.'],
        },
        {
          title: 'Cookies and browser storage',
          text: ['Blurtzy only uses what is strictly necessary to work. Under § 25 (2) no. 2 TDDDG this needs no consent, so there is no cookie banner.'],
          list: [
            'Sign-in cookies: they are only set when you log in or register, and keep you signed in.',
            'Local storage: your language, whether the sound is off, whether you are signed in, and your seat in the room, so that you can keep playing after a reload. Hosts also store the key to their room there. These entries stay until you clear them in your browser.',
          ],
        },
        {
          title: 'Who receives the data',
          text: ['The server is run by Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, Germany. Hetzner processes the data on my behalf.', 'The database is backed up daily. The last seven backups are kept on the server and with DigitalOcean, LLC, 105 Edgeview Drive, Suite 425, Broomfield, CO 80021, USA, which stores them in Frankfurt, Germany, on my behalf. Deleted data therefore remains in backups for about seven days. Access from the USA cannot be ruled out; DigitalOcean states that it is certified under the EU-U.S. Data Privacy Framework (Art. 45 GDPR), and otherwise the standard contractual clauses of the European Commission apply (Art. 46 GDPR).', 'Emails to confirm your account and to reset your password are sent on my behalf by Resend, a service of Plus Five Five, Inc., 2261 Market Street #5039, San Francisco, CA 94114, USA. For this, your email address, the content of the email and delivery data are stored in the USA and deleted after 30 days. Resend states that it participates in the EU-U.S. Data Privacy Framework (Art. 45 GDPR), and the standard contractual clauses of the European Commission apply as well (Art. 46 GDPR). This does not concern players without an account.', 'Apart from AI assistants you connect yourself, I pass on no data unless the law requires it.'],
        },
        {
          title: 'Your rights',
          text: [
            `You have the right to access, rectification, erasure, restriction of processing and data portability (Art. 15 to 20 GDPR). Write to ${MAIL}. If you played without an account, please include the player name, the time and the host, as your entry cannot be found otherwise.`,
            'Right to object: you can object at any time, on grounds relating to your particular situation, to any processing based on Art. 6 (1) (f) GDPR (Art. 21 GDPR).',
            'You can also complain to a data protection authority. The one responsible is the Bayerisches Landesamt für Datenschutzaufsicht: https://www.lda.bayern.de',
            'Providing data is voluntary. However, you cannot play without a name or create an account without an email address. There is no automated decision-making within the meaning of Art. 22 GDPR.',
          ],
        },
        { title: 'Last updated', text: ['December 2026'] },
      ],
    },
  },
};
