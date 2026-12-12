/**
 * Lernstudio für Erwachsene.
 * Modus A: Thema beschreiben → Prompt kopieren → externe KI → JSON einfügen → prüfen → Vorschau → freigeben.
 * Importierte Module sind reine Daten: Es wird niemals fremder Code ausgeführt und kein fremdes HTML eingebettet.
 */
import { useMemo, useRef, useState } from "react";
import { Illustration } from "../../assets/illustrations/Illustration";
import { Dialog, TopBar } from "../../components/TopBar";
import { TaskView } from "../../components/TaskView";
import { href } from "../../app/router";
import { activityTasks } from "../../engine/activity";
import { createRng } from "../../engine/random";
import { createRuntime } from "../../engine/runtime";
import { validateModuleText, type ValidationResult } from "../../engine/validation";
import { GAME_TYPE_MAP, GAME_TYPES } from "../../games/definitions";
import { useStore } from "../../platform/store";
import { DEFAULT_SETTINGS } from "../../platform/types";
import type { LearningModule } from "../../schemas/module";
import { activeProvider } from "../../services/ai/provider";
import { downloadText } from "../parent/ParentArea";
import { buildPrompt, SCOPE_LABEL, type TopicRequest } from "./promptGenerator";
import { Toggle } from "../settings/SettingsView";

export function Studio() {
  return (
    <>
      <TopBar back={{ name: "parent" }} title="Lernstudio" />
      <main className="page stack">
        <section className="card">
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <Illustration id="lab" size={64} />
            <div>
              <h1 style={{ marginBottom: 4 }}>Lernstudio</h1>
              <p style={{ margin: 0 }}>Neue Lernwelten entstehen in drei Schritten: Thema beschreiben, mit einer KI Ihrer Wahl erzeugen, hier prüfen und freigeben. Kinder sehen nur freigegebene Module.</p>
            </div>
          </div>
        </section>
        <PromptStep />
        <ImportStep />
        <ModuleList />
        <ProviderInfo />
      </main>
    </>
  );
}

function PromptStep() {
  const [req, setReq] = useState<TopicRequest>({ topic: "", subject: "Sachunterricht", ageMin: 7, ageMax: 10, grades: [2, 3, 4], goals: "", scope: "klein", gameTypes: ["multiple-choice", "matching", "memory", "text-input"], notes: "" });
  const [prompt, setPrompt] = useState("");
  const [copied, setCopied] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const selectable = GAME_TYPES.filter((g) => !["journey", "map-puzzle", "map-find", "explore", "flag-builder"].includes(g.type));
  return (
    <section className="card stack">
      <h2>1. Thema beschreiben</h2>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          setPrompt(buildPrompt(req));
          setCopied(false);
        }}
      >
        <div className="grid-2">
          <div className="field">
            <label htmlFor="st-topic">Thema</label>
            <input id="st-topic" className="input" required value={req.topic} onChange={(e) => setReq({ ...req, topic: e.target.value })} placeholder="z. B. Die Planeten unseres Sonnensystems" />
          </div>
          <div className="field">
            <label htmlFor="st-subject">Fach</label>
            <input id="st-subject" className="input" value={req.subject} onChange={(e) => setReq({ ...req, subject: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="st-age">Alter</label>
            <div className="row">
              <input id="st-age" className="input" style={{ width: 90 }} type="number" min={4} max={18} value={req.ageMin} onChange={(e) => setReq({ ...req, ageMin: Number(e.target.value) })} aria-label="Alter von" />
              bis
              <input className="input" style={{ width: 90 }} type="number" min={4} max={18} value={req.ageMax} onChange={(e) => setReq({ ...req, ageMax: Number(e.target.value) })} aria-label="Alter bis" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="st-grades">Klassenstufen (mit Komma)</label>
            <input
              id="st-grades"
              className="input"
              value={req.grades.join(", ")}
              onChange={(e) => setReq({ ...req, grades: e.target.value.split(/[,\s]+/).map(Number).filter((n) => n >= 1 && n <= 13) })}
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="st-goals">Lernziele</label>
          <textarea id="st-goals" className="input" style={{ fontFamily: "inherit", fontSize: "1em", minHeight: 80 }} value={req.goals} onChange={(e) => setReq({ ...req, goals: e.target.value })} placeholder="Was sollen Kinder danach wissen oder können?" />
        </div>
        <div className="field">
          <label htmlFor="st-scope">Umfang</label>
          <select id="st-scope" className="input" value={req.scope} onChange={(e) => setReq({ ...req, scope: e.target.value as TopicRequest["scope"] })}>
            {(Object.keys(SCOPE_LABEL) as TopicRequest["scope"][]).map((k) => (
              <option key={k} value={k}>
                {SCOPE_LABEL[k]}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="field" style={{ border: 0, padding: 0 }}>
          <legend className="label">Gewünschte Spielarten</legend>
          <div className="choice-chips">
            {selectable.map((g) => (
              <button
                key={g.type}
                type="button"
                className="chip"
                aria-pressed={req.gameTypes.includes(g.type)}
                onClick={() => setReq({ ...req, gameTypes: req.gameTypes.includes(g.type) ? req.gameTypes.filter((x) => x !== g.type) : [...req.gameTypes, g.type] })}
              >
                {g.name}
              </button>
            ))}
          </div>
          <span className="small muted">Kartenspiele brauchen eigene Kartendaten und sind daher für neue Module noch nicht vorgesehen.</span>
        </fieldset>
        <div className="field">
          <label htmlFor="st-notes">Besonderheiten (optional)</label>
          <input id="st-notes" className="input" value={req.notes} onChange={(e) => setReq({ ...req, notes: e.target.value })} placeholder="z. B. besonders einfache Sprache, Schwerpunkt Wiederholung" />
        </div>
        <button className="btn" type="submit" disabled={!req.topic.trim()}>
          Prompt erzeugen
        </button>
      </form>
      {prompt && (
        <div className="stack">
          <label className="label" htmlFor="st-prompt">
            2. Diesen Text in eine KI Ihrer Wahl kopieren
          </label>
          <textarea id="st-prompt" ref={areaRef} className="input" readOnly value={prompt} style={{ minHeight: 220 }} />
          <div className="row">
            <button
              type="button"
              className="btn btn-sun"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(prompt);
                  setCopied(true);
                } catch {
                  areaRef.current?.select();
                  setCopied(false);
                }
              }}
            >
              In die Zwischenablage kopieren
            </button>
            {copied && <span className="small">Kopiert ✓</span>}
          </div>
          <p className="small muted">Hinweis: Die KI läuft außerhalb dieser App. Geben Sie dort keine persönlichen Daten von Kindern ein.</p>
        </div>
      )}
    </section>
  );
}

function ImportStep() {
  const importModule = useStore((s) => s.importModule);
  const [text, setText] = useState("");
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <section className="card stack">
      <h2>3. Ergebnis einfügen und prüfen</h2>
      <p className="small">Fügen Sie die JSON-Antwort der KI ein oder laden Sie eine Moduldatei. Die Prüfung läuft vollständig auf diesem Gerät.</p>
      <textarea
        className="input"
        aria-label="Modul-JSON"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setResult(null);
          setMsg("");
        }}
        placeholder='{ "format": "lerniversum-module", … }'
      />
      <div className="row">
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) {
              const t = await f.text();
              setText(t);
              setResult(validateModuleText(t));
            }
            e.target.value = "";
          }}
        />
        <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
          Datei wählen …
        </button>
        <a className="btn btn-ghost" href="./modules/einmaleins-schatz.json" download>
          Beispielmodul herunterladen
        </a>
        <span className="spacer" />
        <button type="button" className="btn" disabled={!text.trim()} onClick={() => setResult(validateModuleText(text))}>
          Prüfen
        </button>
      </div>
      {result && <ValidationReport result={result} />}
      {result?.ok && result.module && (
        <>
          <ModulePreview module={result.module} />
          <button
            type="button"
            className="btn btn-sun"
            onClick={() => {
              try {
                importModule(result.module as LearningModule);
                setMsg(`„${result.module?.title}“ wurde übernommen – Status: technisch gültig, inhaltlich ungeprüft. Bitte unten prüfen und freigeben.`);
                setText("");
                setResult(null);
              } catch (e) {
                setMsg(e instanceof Error ? e.message : String(e));
              }
            }}
          >
            Modul übernehmen (noch nicht freigegeben)
          </button>
        </>
      )}
      {msg && <p className="issue warning">{msg}</p>}
    </section>
  );
}

function ValidationReport({ result }: { result: ValidationResult }) {
  return (
    <div className="stack" data-testid="validation">
      {result.ok ? (
        <p className="issue" style={{ background: "var(--ok-bg)", color: "#1e5120" }}>
          ✓ Technisch gültig{result.warnings.length ? ` – mit ${result.warnings.length} Hinweisen` : ""}.
        </p>
      ) : (
        <p className="issue error">✗ Das Modul kann so nicht übernommen werden ({result.errors.length} Fehler).</p>
      )}
      {result.errors.slice(0, 40).map((e, i) => (
        <div key={`e${i}`} className="issue error">
          <strong>{e.path || "Modul"}:</strong> {e.message}
        </div>
      ))}
      {result.warnings.slice(0, 30).map((e, i) => (
        <div key={`w${i}`} className="issue warning">
          <strong>{e.path || "Hinweis"}:</strong> {e.message}
        </div>
      ))}
      {result.stats && (
        <p className="small muted">
          {Object.entries(result.stats)
            .map(([k, v]) => `${k}: ${v}`)
            .join(" · ")}
        </p>
      )}
    </div>
  );
}

export function ModulePreview({ module }: { module: LearningModule }) {
  const rt = useMemo(() => createRuntime(module), [module]);
  const samples = useMemo(() => {
    const rng = createRng(7);
    return activityTasks(rt, {}, { templates: module.taskTemplates.map((t) => t.id), tasks: module.tasks.map((t) => t.id), riddles: module.riddles.map((r) => r.id), rounds: 3, difficulty: "fortgeschritten", rng, now: 0 });
  }, [rt, module]);
  const [i, setI] = useState(0);
  const task = samples[i % Math.max(1, samples.length)];
  return (
    <div className="card stack" style={{ background: "#fffdf7", boxShadow: "inset 0 0 0 2px var(--c-line)" }}>
      <h3>Vorschau: {module.title}</h3>
      <p className="small">
        {module.description} · Alter {module.audience.ageMin}–{module.audience.ageMax} · {module.entities.length} Objekte · {rt.objectives.size} Lernziele
      </p>
      <ol>
        {module.chapters.map((c) => (
          <li key={c.id}>
            <strong>{c.title}</strong>: {c.activities.map((a) => `${a.title} (${GAME_TYPE_MAP.get(a.gameType)?.name ?? a.gameType})`).join(", ")}
          </li>
        ))}
      </ol>
      <p className="small">
        <strong>Quellen:</strong> {module.sources.map((s) => `${s.title} (${s.publisher})`).join("; ")}
      </p>
      {task && (
        <div className="card">
          <p className="small muted">Beispielaufgabe {(i % samples.length) + 1} von {samples.length} (ohne Wertung)</p>
          <TaskView key={task.id + i} task={task} rt={rt} settings={DEFAULT_SETTINGS} onResult={() => undefined} onNext={() => setI(i + 1)} nextLabel="Nächstes Beispiel" preview />
        </div>
      )}
    </div>
  );
}

function ModuleList() {
  const mods = useStore((s) => s.importedModules);
  const approve = useStore((s) => s.approveModule);
  const remove = useStore((s) => s.removeModule);
  const [review, setReview] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [preview, setPreview] = useState<string | null>(null);
  const CHECKS = ["Die Fakten stimmen (stichprobenartig mit den Quellen geprüft).", "Sprache und Inhalte passen zum Alter.", "Jede Frage hat genau eine richtige Antwort.", "Es gibt keine unpassenden oder beängstigenden Inhalte."];
  const reviewing = mods.find((m) => m.module.id === review);
  return (
    <section className="card stack">
      <h2>Importierte Lernwelten</h2>
      {mods.length === 0 && <p className="muted">Noch keine importierten Module.</p>}
      {mods.map((m) => (
        <div key={m.module.id} className="stack" style={{ borderTop: "1px solid #eadfc9", paddingTop: 10 }} data-module={m.module.id}>
          <div className="row">
            <Illustration id={m.module.theme.illustration} size={44} />
            <div style={{ flex: 1 }}>
              <strong>{m.module.title}</strong> <span className="small muted">v{m.module.version}</span>
              <br />
              {m.status === "approved" ? (
                <span className="tag tag-leaf">freigegeben</span>
              ) : (
                <>
                  <span className="tag">technisch gültig</span> <span className="tag tag-sun">inhaltlich ungeprüft</span>
                </>
              )}
            </div>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPreview(preview === m.module.id ? null : m.module.id)}>
              {preview === m.module.id ? "Vorschau schließen" : "Vorschau"}
            </button>
            {m.status !== "approved" && (
              <button type="button" className="btn btn-sun btn-small" onClick={() => setReview(m.module.id)}>
                Prüfen &amp; freigeben
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-small" onClick={() => downloadText(`${m.module.id}.json`, JSON.stringify(m.module, null, 1))}>
              Export
            </button>
            <button type="button" className="btn btn-danger btn-small" onClick={() => remove(m.module.id)}>
              Entfernen
            </button>
          </div>
          {preview === m.module.id && <ModulePreview module={m.module} />}
        </div>
      ))}
      <p className="small muted">
        Freigegebene Module erscheinen bei allen Kindern als Lernwelt. <a href={href({ name: "parent", tab: "daten" })}>Sicherung</a> enthält auch importierte Module.
      </p>
      {reviewing && (
        <Dialog title={`„${reviewing.module.title}“ freigeben`} onClose={() => setReview(null)}>
          <p>Die technische Prüfung ist bestanden. Bitte bestätigen Sie die inhaltliche Prüfung:</p>
          {CHECKS.map((c, i) => (
            <Toggle key={i} label={c} checked={Boolean(checks[`${reviewing.module.id}-${i}`])} onChange={(v) => setChecks({ ...checks, [`${reviewing.module.id}-${i}`]: v })} />
          ))}
          <div className="row" style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setReview(null)}>
              Abbrechen
            </button>
            <span className="spacer" />
            <button
              type="button"
              className="btn btn-sun"
              disabled={!CHECKS.every((_, i) => checks[`${reviewing.module.id}-${i}`])}
              onClick={() => {
                approve(reviewing.module.id);
                setReview(null);
              }}
            >
              Freigeben
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}

function ProviderInfo() {
  const p = activeProvider();
  return (
    <section className="card stack">
      <h2>Direkte KI-Anbindung (Modus B)</h2>
      <p>
        Status: <strong>{p.isConfigured() ? p.label : "nicht eingerichtet"}</strong>
      </p>
      <p className="small">
        Diese Version ruft bewusst keine KI direkt auf: Das würde laufende Kosten verursachen und einen API-Schlüssel erfordern, der niemals im Browser oder im Quellcode liegen darf. Eine spätere Anbindung ist technisch vorbereitet (eigener Server-Endpunkt mit geheimem Schlüssel, Kostenbremse, nur für Erwachsene). Bis dahin nutzen Sie Modus A oben.
      </p>
    </section>
  );
}
