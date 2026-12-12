import { Ole } from "./Companion";

/** Freundlicher Pausenhinweis – erscheint nie mitten in einer Aufgabe, nur zwischen Abenteuern. */
export function BreakNote({ minutes }: { minutes: number }) {
  return (
    <div className="break-note row" role="note" style={{ flexWrap: "nowrap" }}>
      <Ole mood="calm" size={64} />
      <p style={{ margin: 0 }}>
        Du hast heute schon über {minutes} Minuten gelernt – richtig fleißig! Wie wäre es mit einer Pause? Bewegen, trinken, rausschauen. Ich warte hier auf dich.
      </p>
    </div>
  );
}
