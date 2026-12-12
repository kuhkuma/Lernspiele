/**
 * Darstellung und Ablauf einer einzelnen Aufgabe (Auswahl, Karte, Eintippen, Rätsel).
 * Hilfekette bei Fehlern: 1. Tipp → 2. kurze Hervorhebung → 3. Lösung mit Erklärung.
 * Rückmeldungen sind freundlich und konstruktiv, nie beschämend.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { evaluateChoice, evaluateMap, evaluateText, type Outcome } from "../engine/assessment/evaluate";
import type { ModuleRuntime } from "../engine/runtime";
import type { ChoiceTask, MapTask, Task, TextTask } from "../engine/tasks";
import type { Settings } from "../platform/types";
import { sfx } from "../services/audio";
import { Illustration } from "../assets/illustrations/Illustration";
import { Flag } from "./Flag";
import { MapView } from "./MapView";
import { SpeakButton } from "./SpeakButton";

const PRAISE = ["Super!", "Richtig!", "Klasse gemacht!", "Genau!", "Stark!", "Prima!", "Ja, das stimmt!", "Toll erkannt!"];
const PRAISE_ASSISTED = ["Geschafft!", "Jetzt hast du es!", "Richtig – gut drangeblieben!", "Ja, so ist es!"];
const TRY_AGAIN = ["Noch nicht ganz.", "Fast – versuch es noch einmal!", "Hmm, schau noch einmal genau hin.", "Das war knapp daneben."];

function pickText(xs: string[], seed: string): string {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return xs[h % xs.length] as string;
}

export interface TaskViewProps {
  task: Task;
  rt: ModuleRuntime;
  settings: Settings;
  /** Sofort beim Lösen oder Auflösen – damit der Lernstand auch bei Abbruch gespeichert ist */
  onResult: (o: Outcome) => void;
  onNext: () => void;
  nextLabel?: string;
  mapHeight?: number | string;
  /** Vorschau im Lernstudio: keine Wertung */
  preview?: boolean;
}

type Phase = "answer" | "solved" | "revealed";

export function TaskView(props: TaskViewProps) {
  const { task, settings } = props;
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState(0);
  const [phase, setPhase] = useState<Phase>("answer");
  const [wrong, setWrong] = useState<string[]>([]);
  const [flash, setFlash] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "try" | "info"; text: string } | null>(null);
  const [cluesShown, setCluesShown] = useState(1);
  const [assistedByAlmost, setAssistedByAlmost] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const isRiddle = task.mechanic === "riddle";

  useEffect(() => {
    setAttempts(0);
    setHints(0);
    setPhase("answer");
    setWrong([]);
    setFlash(false);
    setMessage(null);
    setCluesShown(1);
    setAssistedByAlmost(false);
  }, [task.id]);

  useEffect(() => {
    if (phase !== "answer") nextRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const finish = (correct: boolean, extra?: Partial<Outcome>) => {
    const o: Outcome = {
      objectiveId: task.objectiveId,
      mechanic: task.mechanic,
      correct,
      firstTry: attempts === 0 && !assistedByAlmost,
      hintsUsed: isRiddle ? 0 : hints,
      at: Date.now(),
      ...(wrong.length ? { wrongChoices: wrong } : {}),
      ...extra,
    };
    if (!props.preview) props.onResult(o);
  };

  const onCorrect = (extra?: Partial<Outcome>) => {
    setPhase("solved");
    sfx("correct");
    const independent = attempts === 0 && hints === 0 && !extra;
    setMessage({ kind: "ok", text: `${pickText(independent ? PRAISE : PRAISE_ASSISTED, task.id + attempts)} ${task.explanation}` });
    finish(true, extra);
  };

  const onWrong = (choiceLabel?: string) => {
    const n = attempts + 1;
    setAttempts(n);
    sfx("try");
    if (choiceLabel) setWrong((w) => [...w, choiceLabel]);
    if (n >= 3) {
      setPhase("revealed");
      setMessage({ kind: "info", text: `So ist es richtig: ${answerText(task, props.rt)}. ${task.explanation}` });
      finish(false, { wrongChoices: choiceLabel ? [...wrong, choiceLabel] : wrong });
      return;
    }
    if (isRiddle && cluesShown < task.hints.length) {
      setCluesShown((c) => c + 1);
      setMessage({ kind: "try", text: `${pickText(TRY_AGAIN, task.id + n)} Hier ist noch ein Hinweis.` });
      return;
    }
    if (n === 1) {
      const hint = task.hints[Math.min(hints, task.hints.length - 1)];
      if (!isRiddle) setHints((h) => Math.min(task.hints.length, h + 1));
      setMessage({ kind: "try", text: `${pickText(TRY_AGAIN, task.id + n)} ${isRiddle ? "Lies alle Hinweise noch einmal." : `Tipp: ${hint ?? ""}`}` });
    } else {
      setMessage({ kind: "try", text: "Schau mal – ich zeige es dir kurz. Dann bist du wieder dran!" });
      setFlash(true);
      setTimeout(() => setFlash(false), 1600);
    }
  };

  const askHint = () => {
    sfx("tap");
    if (isRiddle) {
      setCluesShown((c) => Math.min(task.hints.length, c + 1));
      return;
    }
    const h = Math.min(task.hints.length, hints + 1);
    setHints(h);
    setMessage({ kind: "info", text: `Tipp: ${task.hints[h - 1] ?? task.hints[task.hints.length - 1] ?? ""}` });
  };

  const speakText = [task.story, task.prompt, ...(isRiddle ? task.hints.slice(0, cluesShown) : [])].filter(Boolean).join(" ");
  const done = phase !== "answer";

  return (
    <div className="task" data-task={task.id} data-phase={phase}>
      <div className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
        <div style={{ flex: 1 }}>
          {task.story && <p className="task-story">{task.story}</p>}
          <div className="task-prompt" id={`prompt-${task.id}`}>
            {task.prompt}
          </div>
        </div>
        <SpeakButton text={speakText} />
      </div>
      {isRiddle && (
        <ol className="card card-tight" style={{ margin: 0, paddingLeft: 36 }} aria-live="polite">
          {task.hints.slice(0, cluesShown).map((c, i) => (
            <li key={i} style={{ marginBottom: 4, fontWeight: 600 }}>
              {c}
            </li>
          ))}
        </ol>
      )}
      {task.media?.type === "flag" && (
        <div className="center">
          <Flag flag={task.media.flag} width={180} accessible={settings.accessibleColors} />
        </div>
      )}
      {task.media?.type === "illustration" && (
        <div className="center">
          <Illustration id={task.media.id} size={96} />
        </div>
      )}

      {task.kind === "choice" && <ChoiceInput task={task} settings={settings} done={done} flash={flash} wrong={wrong} onPick={(id, label) => (evaluateChoice(task, id) ? onCorrect() : onWrong(label))} />}
      {task.kind === "map" && (
        <MapInput task={task} rt={props.rt} done={done} flash={flash} wrongIds={wrong} height={props.mapHeight} onPick={(id, name) => (evaluateMap(task, id) ? onCorrect() : onWrong(name))} accessible={settings.accessibleColors} />
      )}
      {task.kind === "text" && (
        <TextInput
          task={task}
          done={done}
          flash={flash}
          onSubmit={(value) => {
            const v = evaluateText(task, value);
            if (v === "correct") onCorrect();
            else if (v === "almost") {
              setAssistedByAlmost(true);
              setPhase("solved");
              sfx("correct");
              setMessage({ kind: "ok", text: `Fast perfekt! Geschrieben wird es so: ${task.answerDisplay}. ${task.explanation}` });
              if (!props.preview) props.onResult({ objectiveId: task.objectiveId, mechanic: task.mechanic, correct: true, firstTry: false, hintsUsed: hints, at: Date.now() });
            } else onWrong(value.trim() || undefined);
          }}
          onLetter={() => setHints((h) => h + 1)}
        />
      )}

      <div aria-live="polite" aria-atomic="true">
        {message && (
          <div className={`feedback ${message.kind}`} role="status">
            <div>
              <strong>{message.kind === "ok" ? "✓ " : message.kind === "try" ? "↻ " : "ℹ "}</strong>
              {message.text}
            </div>
          </div>
        )}
      </div>

      <div className="row">
        {!done && (task.hints.length > hints && !isRiddle ? true : isRiddle && cluesShown < task.hints.length) && (
          <button type="button" className="btn btn-ghost" onClick={askHint}>
            {isRiddle ? "Nächster Hinweis" : "Tipp"}
          </button>
        )}
        <span className="spacer" />
        {done && (
          <button ref={nextRef} type="button" className="btn btn-sun btn-big" onClick={props.onNext}>
            {props.nextLabel ?? "Weiter"} →
          </button>
        )}
      </div>
    </div>
  );
}

function answerText(task: Task, rt: ModuleRuntime): string {
  if (task.kind === "text") return task.answerDisplay;
  if (task.kind === "choice") return task.options.filter((o) => task.correct.includes(o.id)).map((o) => o.label).join(" oder ");
  const names = task.targets.map((r) => {
    const eid = task.regionToEntity[r];
    return (eid && rt.entities.get(eid)?.name) ?? r;
  });
  return names.join(", ");
}

function ChoiceInput({ task, settings, done, flash, wrong, onPick }: { task: ChoiceTask; settings: Settings; done: boolean; flash: boolean; wrong: string[]; onPick: (id: string, label: string) => void }) {
  const [shake, setShake] = useState<string | null>(null);
  const flagMode = task.optionsAs === "flag";
  return (
    <div className="options" role="group" aria-labelledby={`prompt-${task.id}`} style={flagMode ? { gridTemplateColumns: "repeat(auto-fit, minmax(min(46%, 170px), 1fr))" } : undefined}>
      {task.options.map((o, i) => {
        const isCorrect = task.correct.includes(o.id);
        const isWrong = wrong.includes(o.label);
        const cls = [done && isCorrect ? "is-correct" : "", isWrong ? "is-wrong" : "", flash && isCorrect ? "is-hint" : "", shake === o.id ? "shake" : "", flagMode ? "option-flag" : ""].join(" ");
        return (
          <button
            key={o.id}
            type="button"
            className={`option ${cls}`}
            disabled={done || isWrong}
            data-option={o.id}
            data-correct={isCorrect ? "true" : undefined}
            aria-label={flagMode ? `Flagge ${i + 1}${done ? `: ${o.label}` : ""}` : undefined}
            onClick={() => {
              if (!isCorrect) {
                setShake(o.id);
                setTimeout(() => setShake(null), 350);
              }
              onPick(o.id, o.label);
            }}
          >
            {flagMode && o.flag ? (
              <>
                <Flag flag={o.flag} width={130} accessible={settings.accessibleColors} />
                {done && <span>{o.label}</span>}
              </>
            ) : (
              <span>{o.label}</span>
            )}
            {done && isCorrect && <span className="mark" aria-hidden="true">✓</span>}
            {isWrong && <span className="sr-only">(nicht richtig)</span>}
          </button>
        );
      })}
    </div>
  );
}

function MapInput({ task, rt, done, flash, wrongIds, onPick, height, accessible }: { task: MapTask; rt: ModuleRuntime; done: boolean; flash: boolean; wrongIds: string[]; onPick: (regionId: string, name: string) => void; height?: number | string | undefined; accessible: boolean }) {
  const map = rt.maps.get(task.mapId);
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => setPicked([]), [task.id]);
  const selectable = useMemo(() => new Set(task.selectable), [task.selectable]);
  const nameOf = (rid: string) => {
    const eid = task.regionToEntity[rid];
    return (eid && rt.entities.get(eid)?.name) || map?.regions.find((r) => r.id === rid)?.name || rid;
  };
  if (!map) return <p>Karte fehlt.</p>;
  const isEuropa = map.regions.some((r) => r.id === "DE") && !task.selectable.includes("DE");
  // Flüsse und Gebirge sind keine Gebiete, sondern Linien/Flächen
  const featureMode = task.selectable.some((id) => !map.regions.some((r) => r.id === id));
  const pick = (id: string) => {
    if (done || (picked.includes(id) && !task.targets.includes(id))) return;
    setPicked((p) => [...p, id]);
    onPick(id, nameOf(id));
  };
  return (
    <div className="stack" data-map-targets={task.targets.join(",")}>
      <MapView
        map={map}
        ariaLabel={`Karte: ${map.title}`}
        height={height ?? "min(62vh, 600px)"}
        selectable={done || featureMode ? "none" : selectable}
        focus={isEuropa ? ["DE", ...task.selectable.filter((r) => ["DK", "PL", "CZ", "AT", "CH", "FR", "LU", "BE", "NL"].includes(r))] : undefined}
        showLines={featureMode}
        showAreas
        onSelectFeature={featureMode ? (id) => task.selectable.includes(id) && pick(id) : undefined}
        featureClass={(id) => {
          if (!featureMode) return undefined;
          if (done && task.targets.includes(id)) return "f-correct";
          if (picked.includes(id) && !task.targets.includes(id)) return "f-wrong";
          if (flash && task.targets.includes(id)) return "f-hint";
          return undefined;
        }}
        regionClass={(id) => {
          if (featureMode) return undefined;
          if (done && task.targets.includes(id)) return "is-correct";
          if (picked.includes(id) && !task.targets.includes(id)) return "is-wrong";
          if (flash && task.targets.includes(id)) return "is-hint";
          if (id === "DE" && isEuropa) return "is-focus";
          if (!selectable.has(id)) return "is-dim";
          return undefined;
        }}
        labelFor={(id) => {
          if (id === "DE" && isEuropa) return "Deutschland";
          if (featureMode) return undefined;
          if (done && task.targets.includes(id)) return nameOf(id);
          if (picked.includes(id)) return nameOf(id);
          return undefined;
        }}
        onSelect={pick}
      />
      {wrongIds.length > 0 && !done && <p className="small muted">Angetippt: {wrongIds.join(", ")} – das war noch nicht das gesuchte Gebiet.</p>}
      {accessible && <p className="small muted">Grün gestreift = richtig, rot gepunktet = noch nicht richtig.</p>}
    </div>
  );
}

function TextInput({ task, done, flash, onSubmit, onLetter }: { task: TextTask; done: boolean; flash: boolean; onSubmit: (v: string) => void; onLetter: () => void }) {
  const [value, setValue] = useState("");
  const [letters, setLetters] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setValue("");
    setLetters(0);
    inputRef.current?.focus({ preventScroll: true });
  }, [task.id]);
  const answer = task.answerDisplay;
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        if (!done && value.trim()) onSubmit(value);
      }}
    >
      <label className="sr-only" htmlFor={`in-${task.id}`}>
        Deine Antwort
      </label>
      <input
        ref={inputRef}
        id={`in-${task.id}`}
        className="input"
        style={{ flex: "1 1 220px", fontSize: "1.2em", fontWeight: 700 }}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={done}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        placeholder={letters > 0 ? `${answer.slice(0, letters)}…` : "Antwort eintippen"}
      />
      {!done && (
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              const n = Math.min(answer.length - 1, letters + 1);
              setLetters(n);
              setValue(answer.slice(0, n));
              onLetter();
              inputRef.current?.focus();
            }}
          >
            Buchstabenhilfe
          </button>
          <button type="submit" className="btn" disabled={!value.trim()}>
            Prüfen
          </button>
        </>
      )}
      {flash && !done && (
        <p className="small" style={{ width: "100%" }}>
          Das Wort beginnt mit <strong>{answer.slice(0, 2)}</strong> und hat {answer.length} Zeichen.
        </p>
      )}
    </form>
  );
}
