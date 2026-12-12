/** Datenschutz und Informationen für Erwachsene – in einfacher Sprache. */
import { TopBar } from "../../components/TopBar";
import { APP_NAME, APP_VERSION } from "../../platform/config";
import { useActiveProfile } from "../../platform/store";

export function About() {
  const p = useActiveProfile();
  return (
    <>
      <TopBar back={p ? { name: "home" } : { name: "start" }} title="Datenschutz & Info" />
      <main className="page page-narrow stack">
        <section className="card">
          <h2>{APP_NAME} – kurz erklärt</h2>
          <ul>
            <li>Keine Anmeldung, keine Werbung, keine In-App-Käufe, kein Tracking.</li>
            <li>Alle Daten bleiben in diesem Browser (IndexedDB). Es gibt keinen Server, der Lernstände speichert.</li>
            <li>Kein Chat, keine öffentliche Bestenliste, keine Kamera, kein Mikrofon.</li>
            <li>Kinder lösen keine KI-Aufrufe aus. Neue Lernwelten können Erwachsene im Lernstudio importieren; importierte Inhalte sind reine Daten und können keinen Programmcode ausführen.</li>
            <li>Nach dem ersten Laden funktioniert die App auch ohne Internet.</li>
          </ul>
        </section>
        <section className="card">
          <h2>Welche Daten werden gespeichert?</h2>
          <ul>
            <li>Profil: Spitzname, Tier-Avatar, Klasse, Altersgruppe und Einstellungen.</li>
            <li>Lernstand: pro Lernziel Anzahl der Versuche, selbstständig/mit Hilfe gelöst, Wiederholungstermin.</li>
            <li>Gesammelte Stempel, Abzeichen, Sammelstücke, Urkunden.</li>
            <li>Lernzeit pro Tag (nur Minuten und Anzahl Aufgaben) und häufige Verwechslungen (z. B. „Frankfurt statt Wiesbaden“).</li>
            <li>Vom Elternbereich: optionaler PIN (nur als Prüfsumme), Übungsaufträge, importierte Lernmodule.</li>
          </ul>
          <p>Nicht abgefragt werden: Geburtsdatum, Adresse, Schule, E-Mail, Fotos.</p>
          <p>Export und vollständiges Löschen: Elternbereich → Daten.</p>
        </section>
        <section className="card">
          <h2>Version</h2>
          <p>
            {APP_NAME} {APP_VERSION}. Karten: Natural Earth (gemeinfrei). Schriften: Fredoka und Nunito (SIL Open Font License), lokal eingebunden.
          </p>
        </section>
      </main>
    </>
  );
}
