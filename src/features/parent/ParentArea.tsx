/**
 * Elternbereich: Lernstand, Verwechslungen, Empfehlungen, Übungsaufträge, Einstellungen und Daten.
 * Der optionale PIN ist nur eine Kindersperre auf diesem Gerät – kein Schutz vor Personen mit Gerätezugriff.
 */
import { useMemo, useRef, useState } from "react";
import { Avatar } from "../../assets/illustrations/Illustration";
import { Dialog, TopBar } from "../../components/TopBar";
import { go, href } from "../../app/router";
import { statusOf, STATUS_LABEL } from "../../engine/adaptive/mastery";
import { groupSummary } from "../../engine/rewards/rewards";
import type { ModuleRuntime } from "../../engine/runtime";
import { availableModules, getRuntime, useStore } from "../../platform/store";
import { todayKey, type Difficulty, type Profile } from "../../platform/types";
import { Toggle } from "../settings/SettingsView";
import { formatMinutes } from "../shared/learning";

let unlockedThisSession = false;

export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PinGate({ onOk }: { onOk: () => void }) {
  const check = useStore((s) => s.checkPin);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  return (
    <form
      className="card stack"
      style={{ maxWidth: 420, margin: "40px auto" }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (await check(pin)) {
          unlockedThisSession = true;
          onOk();
        } else setErr("Der PIN stimmt nicht.");
      }}
    >
      <h2>Bereich für Erwachsene</h2>
      <div className="field">
        <label htmlFor="pin">PIN</label>
        <input id="pin" className="input" type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value)} />
      </div>
      {err && <p className="issue error">{err}</p>}
      <button className="btn" type="submit">
        Öffnen
      </button>
      <p className="small muted">PIN vergessen? Im Browser die Website-Daten löschen setzt alles zurück (auch die Lernstände).</p>
    </form>
  );
}

function AdultCheck({ onOk }: { onOk: () => void }) {
  // Kleine Rechenaufgabe als Hürde, wenn kein PIN gesetzt ist (kein Sicherheitsmerkmal).
  const [a] = useState(() => 6 + Math.floor(Math.random() * 7));
  const [b] = useState(() => 11 + Math.floor(Math.random() * 8));
  const [v, setV] = useState("");
  return (
    <form
      className="card stack"
      style={{ maxWidth: 460, margin: "40px auto" }}
      onSubmit={(e) => {
        e.preventDefault();
        if (Number(v) === a * b) {
          unlockedThisSession = true;
          onOk();
        }
      }}
    >
      <h2>Bereich für Erwachsene</h2>
      <p>Bitte rechnen: Wie viel ist {a} × {b}?</p>
      <input className="input" inputMode="numeric" aria-label="Ergebnis" value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn" type="submit">
        Weiter
      </button>
      <p className="small muted">Tipp: Unter „Einstellungen“ können Sie einen PIN festlegen.</p>
    </form>
  );
}

const TABS = [
  { id: "ueberblick", label: "Überblick" },
  { id: "auftraege", label: "Übungsaufträge" },
  { id: "einstellungen", label: "Einstellungen" },
  { id: "profile", label: "Profile" },
  { id: "daten", label: "Daten" },
];

export function ParentArea({ tab }: { tab?: string | undefined }) {
  const parentPin = useStore((s) => s.parentPin);
  const profiles = useStore((s) => s.profiles);
  const activeId = useStore((s) => s.activeProfileId);
  const [ok, setOk] = useState(unlockedThisSession);
  const [pid, setPid] = useState<string | null>(activeId ?? profiles[0]?.id ?? null);
  const current = tab && TABS.some((t) => t.id === tab) ? tab : "ueberblick";
  const profile = profiles.find((p) => p.id === pid) ?? profiles[0];

  return (
    <>
      <TopBar back={activeId ? { name: "home" } : { name: "start" }} title="Für Erwachsene" />
      <main className="page">
        {!ok ? (
          parentPin ? (
            <PinGate onOk={() => setOk(true)} />
          ) : (
            <AdultCheck onOk={() => setOk(true)} />
          )
        ) : (
          <>
            <div className="tabs" role="tablist">
              {TABS.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={current === t.id} onClick={() => go({ name: "parent", tab: t.id })}>
                  {t.label}
                </button>
              ))}
              <a className="btn btn-sun btn-small" href={href({ name: "studio" })}>
                Lernstudio
              </a>
            </div>
            {profiles.length > 1 && current !== "profile" && current !== "daten" && (
              <div className="row" style={{ marginBottom: 14 }} role="group" aria-label="Profil wählen">
                {profiles.map((p) => (
                  <button key={p.id} type="button" className="chip" aria-pressed={profile?.id === p.id} onClick={() => setPid(p.id)} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Avatar id={p.avatar} size={30} /> {p.name}
                  </button>
                ))}
              </div>
            )}
            {current === "ueberblick" && (profile ? <Overview profile={profile} /> : <NoProfile />)}
            {current === "auftraege" && (profile ? <Missions profile={profile} /> : <NoProfile />)}
            {current === "einstellungen" && <ParentSettings profile={profile} />}
            {current === "profile" && <ProfilesTab />}
            {current === "daten" && <DataTab />}
          </>
        )}
      </main>
    </>
  );
}

function NoProfile() {
  return (
    <div className="card">
      Noch kein Profil vorhanden. <a href={href({ name: "profile-new" })}>Profil anlegen</a>
    </div>
  );
}

interface Recommendation {
  text: string;
}

export function recommendations(profile: Profile, rt: ModuleRuntime, now: number): Recommendation[] {
  const out: Recommendation[] = [];
  const objs = profile.progress[rt.module.id]?.objectives ?? {};
  const due = [...rt.objectives.values()].filter((o) => statusOf(objs[o.id], now) === "wiederholen");
  if (due.length) out.push({ text: `${due.length} Lernziele sind zur Wiederholung fällig (z. B. ${due.slice(0, 3).map((o) => o.label).join(", ")}). Die Kachel „Wiederholen“ auf der Startseite übt genau diese.` });
  const groups = groupSummary(rt, objs, now).filter((g) => g.group.core && g.total > 0);
  const started = groups.filter((g) => g.practicing + g.learned > 0);
  const weakest = [...started].sort((a, b) => a.learned / a.total - b.learned / b.total)[0];
  if (weakest && weakest.learned < weakest.total) out.push({ text: `Am wenigsten gefestigt ist „${weakest.group.label}“ (${weakest.learned} von ${weakest.total}). Ein Übungsauftrag zu diesem Thema kann helfen.` });
  const conf = topConfusions(profile, rt.module.id, rt)[0];
  if (conf && conf.count >= 2) out.push({ text: `Häufige Verwechslung: Bei „${conf.label}“ wurde ${conf.count}× „${conf.chosen}“ gewählt. Darüber zu sprechen, hilft oft mehr als weiteres Üben.` });
  const untouched = groups.filter((g) => g.practicing + g.learned === 0);
  if (untouched.length && started.length) out.push({ text: `Noch nicht begonnen: ${untouched.map((g) => g.group.label).join(", ")}.` });
  if (!out.length) out.push({ text: "Alles im grünen Bereich. Kurze, regelmäßige Lernzeiten (5–15 Minuten) wirken besser als lange Einheiten." });
  return out;
}

export function topConfusions(profile: Profile, moduleId: string, rt: ModuleRuntime) {
  const map = new Map<string, { label: string; chosen: string; count: number }>();
  for (const c of profile.confusions) {
    if (c.moduleId !== moduleId) continue;
    const key = `${c.objectiveId}|${c.chosen}`;
    const label = rt.objectives.get(c.objectiveId)?.label ?? c.objectiveId;
    const e = map.get(key) ?? { label, chosen: c.chosen, count: 0 };
    e.count++;
    map.set(key, e);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

function Overview({ profile }: { profile: Profile }) {
  const imported = useStore((s) => s.importedModules);
  const modules = availableModules({ importedModules: imported });
  const now = Date.now();
  const days = Array.from({ length: 14 }, (_, i) => todayKey(now - (13 - i) * 86400000));
  const sessions = new Map(profile.sessions.map((s) => [s.date, s]));
  const maxSec = Math.max(60, ...days.map((d) => sessions.get(d)?.seconds ?? 0));
  const week = days.slice(-7).reduce((a, d) => a + (sessions.get(d)?.seconds ?? 0), 0);
  const missions = days.reduce((a, d) => a + (sessions.get(d)?.missions ?? 0), 0);
  const today = sessions.get(todayKey(now));
  return (
    <div className="stack">
      <div className="grid">
        <div className="card">
          <div className="muted small">Heute</div>
          <div style={{ fontSize: "1.6em", fontWeight: 800 }}>{formatMinutes(today?.seconds ?? 0)}</div>
          <div className="small muted">{today?.tasks ?? 0} Aufgaben, davon {today?.independent ?? 0} selbstständig</div>
        </div>
        <div className="card">
          <div className="muted small">Letzte 7 Tage</div>
          <div style={{ fontSize: "1.6em", fontWeight: 800 }}>{formatMinutes(week)}</div>
          <div className="small muted">Empfohlen: {profile.settings.dailyMinutes ? `${profile.settings.dailyMinutes} Min. pro Tag` : "keine Vorgabe"}</div>
        </div>
        <div className="card">
          <div className="muted small">Kurze Missionen (14 Tage)</div>
          <div style={{ fontSize: "1.6em", fontWeight: 800 }}>{missions}</div>
        </div>
      </div>
      <section className="card">
        <h3>Lernzeit der letzten 14 Tage</h3>
        <div className="bars" role="img" aria-label="Lernzeit pro Tag in Minuten">
          {days.map((d) => {
            const sec = sessions.get(d)?.seconds ?? 0;
            return <div key={d} style={{ height: `${(100 * sec) / maxSec}%` }} title={`${deDate(d)}: ${formatMinutes(sec)}`} />;
          })}
        </div>
        <div className="row row-between small muted">
          <span>{deDate(days[0] ?? "")}</span>
          <span>heute</span>
        </div>
      </section>
      {modules.map((m) => {
        const rt = getRuntime(m);
        const objs = profile.progress[m.id]?.objectives ?? {};
        const groups = groupSummary(rt, objs, now).filter((g) => g.total > 0);
        if (!Object.keys(objs).length) return null;
        const conf = topConfusions(profile, m.id, rt).slice(0, 6);
        const byStatus = (st: string) => [...rt.objectives.values()].filter((o) => statusOf(objs[o.id], now) === st);
        return (
          <section key={m.id} className="card stack">
            <h2>{m.title}</h2>
            <table className="simple">
              <thead>
                <tr>
                  <th>Thema</th>
                  <th>Gelernt</th>
                  <th>Sicher</th>
                  <th>In Übung</th>
                  <th>Fällig</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g.group.id}>
                    <td>
                      {g.group.label} {!g.group.core && <span className="tag tag-sun">Zusatz</span>}
                    </td>
                    <td>
                      {g.learned} / {g.total}
                    </td>
                    <td>{g.secure}</td>
                    <td>{g.practicing}</td>
                    <td>{g.due}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="grid-2">
              <div>
                <h3>Empfehlungen</h3>
                <ul>
                  {recommendations(profile, rt, now).map((r, i) => (
                    <li key={i}>{r.text}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Häufige Verwechslungen</h3>
                {conf.length ? (
                  <ul>
                    {conf.map((c, i) => (
                      <li key={i}>
                        {c.label}: „{c.chosen}“ ({c.count}×)
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">Keine auffälligen Verwechslungen.</p>
                )}
              </div>
            </div>
            <details>
              <summary>
                <strong>{STATUS_LABEL.sicher}</strong> ({byStatus("sicher").length}) und <strong>{STATUS_LABEL.wiederholen}</strong> ({byStatus("wiederholen").length})
              </summary>
              <p className="small">
                <strong>Sicher:</strong> {byStatus("sicher").map((o) => o.label).join(", ") || "–"}
              </p>
              <p className="small">
                <strong>Fällig:</strong> {byStatus("wiederholen").map((o) => o.label).join(", ") || "–"}
              </p>
            </details>
            <p className="small muted">
              „Gelernt“ = mindestens zweimal selbstständig richtig, mit Abstand wiederholt. „Sicher“ = mehrfach selbstständig richtig, über mehrere Tage und mit verschiedenen Spielarten. Ein einzelner Treffer zählt nie als sicher. Die Angaben beschreiben nur den Übungsstand in dieser App – keine Bewertung des Kindes.
            </p>
          </section>
        );
      })}
    </div>
  );
}

function Missions({ profile }: { profile: Profile }) {
  const imported = useStore((s) => s.importedModules);
  const add = useStore((s) => s.addCustomMission);
  const remove = useStore((s) => s.removeCustomMission);
  const modules = availableModules({ importedModules: imported });
  const [moduleId, setModuleId] = useState(modules[0]?.id ?? "");
  const [groups, setGroups] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState(10);
  const mod = modules.find((m) => m.id === moduleId);
  const rt = mod ? getRuntime(mod) : undefined;
  const objectiveIds = useMemo(() => (rt ? [...rt.objectives.values()].filter((o) => groups.includes(o.group)).map((o) => o.id) : []), [rt, groups]);
  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!mod || !objectiveIds.length) return;
          add({ moduleId: mod.id, title: title.trim() || `Übung: ${groups.map((g) => mod.objectiveGroups.find((x) => x.id === g)?.label).join(", ")}`, objectiveIds, minutes }, profile.id);
          setGroups([]);
          setTitle("");
        }}
      >
        <h2>Neuer Übungsauftrag für {profile.name}</h2>
        <p className="small muted">Ein Übungsauftrag erscheint auf der Startseite des Kindes. Die Aufgaben stellt das Lernsystem passend zusammen – ganz ohne KI.</p>
        <div className="field">
          <label htmlFor="mmod">Lernwelt</label>
          <select id="mmod" className="input" value={moduleId} onChange={(e) => { setModuleId(e.target.value); setGroups([]); }}>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="field" style={{ border: 0, padding: 0 }}>
          <legend className="label">Themen</legend>
          {mod?.objectiveGroups.map((g) => (
            <Toggle key={g.id} label={g.label} checked={groups.includes(g.id)} onChange={(v) => setGroups(v ? [...groups, g.id] : groups.filter((x) => x !== g.id))} />
          ))}
        </fieldset>
        <div className="field">
          <label htmlFor="mtitle">Titel (optional)</label>
          <input id="mtitle" className="input" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="mmin">Dauer</label>
          <select id="mmin" className="input" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
            {[5, 10, 15].map((m) => (
              <option key={m} value={m}>
                ca. {m} Minuten
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn" disabled={!objectiveIds.length}>
          Auftrag anlegen ({objectiveIds.length} Lernziele)
        </button>
      </form>
      <section className="card">
        <h2>Aktuelle Aufträge</h2>
        {profile.customMissions.length === 0 ? (
          <p className="muted">Keine Übungsaufträge.</p>
        ) : (
          <ul className="stack" style={{ paddingLeft: 18 }}>
            {profile.customMissions.map((m) => (
              <li key={m.id}>
                <strong>{m.title}</strong> · {m.objectiveIds.length} Lernziele · ca. {m.minutes} Min.{" "}
                <button type="button" className="btn btn-danger btn-small" onClick={() => remove(m.id, profile.id)}>
                  Entfernen
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ParentSettings({ profile }: { profile: Profile | undefined }) {
  const update = useStore((s) => s.updateSettings);
  const setPin = useStore((s) => s.setPin);
  const hasPin = useStore((s) => Boolean(s.parentPin));
  const [pin, setPinInput] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      {profile && (
        <section className="card stack">
          <h2>Lernen für {profile.name}</h2>
          <div className="field">
            <label htmlFor="diff">Schwierigkeit</label>
            <select id="diff" className="input" value={profile.settings.difficulty} onChange={(e) => update({ difficulty: e.target.value as Difficulty }, profile.id)}>
              <option value="auto">Automatisch (empfohlen)</option>
              <option value="anfaenger">Anfänger – leichte Auswahl, alle Umrisse</option>
              <option value="fortgeschritten">Fortgeschritten</option>
              <option value="experte">Experte – knifflige Verwechslungen</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="mins">Empfohlene Lernzeit pro Tag</label>
            <select id="mins" className="input" value={profile.settings.dailyMinutes} onChange={(e) => update({ dailyMinutes: Number(e.target.value) }, profile.id)}>
              {[0, 10, 15, 20, 30, 45].map((m) => (
                <option key={m} value={m}>
                  {m === 0 ? "keine Vorgabe" : `${m} Minuten`}
                </option>
              ))}
            </select>
            <span className="small muted">Danach schlägt Ole freundlich eine Pause vor – nie mitten in einer Aufgabe. Es wird nichts gesperrt.</span>
          </div>
        </section>
      )}
      <section className="card stack">
        <h2>Eltern-PIN</h2>
        <p className="small">Der PIN ist eine einfache Kindersperre für diesen Bereich auf diesem Gerät. Er ist kein echter Zugangsschutz: Wer das Gerät bedienen kann, kann die Browserdaten löschen.</p>
        <form
          className="row"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!/^\d{4,8}$/.test(pin)) {
              setMsg("Bitte 4 bis 8 Ziffern verwenden.");
              return;
            }
            await setPin(pin);
            setPinInput("");
            setMsg("PIN gespeichert.");
          }}
        >
          <input className="input" style={{ flex: 1 }} type="password" inputMode="numeric" aria-label="Neuer PIN" placeholder="Neuer PIN (4–8 Ziffern)" value={pin} onChange={(e) => setPinInput(e.target.value)} autoComplete="new-password" />
          <button className="btn" type="submit">
            {hasPin ? "Ändern" : "Festlegen"}
          </button>
        </form>
        {hasPin && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={async () => {
              await setPin(null);
              setMsg("PIN entfernt.");
            }}
          >
            PIN entfernen
          </button>
        )}
        {msg && <p className="small">{msg}</p>}
      </section>
    </div>
  );
}

function ProfilesTab() {
  const profiles = useStore((s) => s.profiles);
  return (
    <section className="card stack">
      <h2>Profile auf diesem Gerät</h2>
      {profiles.map((p) => (
        <div key={p.id} className="row">
          <Avatar id={p.avatar} size={44} />
          <strong>{p.name}</strong>
          <span className="small muted">
            {p.grade}. Klasse · {p.ageGroup}
          </span>
          <span className="spacer" />
          <a className="btn btn-ghost btn-small" href={href({ name: "profile-edit", id: p.id })}>
            Bearbeiten
          </a>
        </div>
      ))}
      <a className="btn" href={href({ name: "profile-new" })}>
        Neues Profil
      </a>
    </section>
  );
}

function DataTab() {
  const profiles = useStore((s) => s.profiles);
  const exportData = useStore((s) => s.exportData);
  const importData = useStore((s) => s.importData);
  const resetAll = useStore((s) => s.resetAll);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [word, setWord] = useState("");
  const date = new Date().toISOString().slice(0, 10);
  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <section className="card stack">
        <h2>Sichern und übertragen</h2>
        <p className="small">Alle Daten liegen nur in diesem Browser. Mit einer Sicherung können Sie Lernstände auf ein anderes Gerät mitnehmen. Der Eltern-PIN wird nicht exportiert.</p>
        <button type="button" className="btn" onClick={() => downloadText(`lerniversum-sicherung-${date}.json`, exportData())}>
          Alles exportieren
        </button>
        {profiles.map((p) => (
          <button key={p.id} type="button" className="btn btn-ghost" onClick={() => downloadText(`lerniversum-profil-${date}.json`, exportData(p.id))}>
            Nur „{p.name}“ exportieren
          </button>
        ))}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              importData(await f.text());
              setMsg("Sicherung wurde eingelesen.");
            } catch (err) {
              setMsg(`Import fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}`);
            }
            e.target.value = "";
          }}
        />
        <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
          Sicherung importieren …
        </button>
        {msg && <p className="small">{msg}</p>}
      </section>
      <section className="card stack">
        <h2>Alles löschen</h2>
        <p className="small">Löscht alle Profile, Lernstände, importierten Module und den PIN von diesem Gerät.</p>
        <button type="button" className="btn btn-danger" onClick={() => setConfirm(true)}>
          Alle Daten löschen …
        </button>
        <a className="small" href={href({ name: "about" })}>
          Welche Daten werden gespeichert?
        </a>
      </section>
      {confirm && (
        <Dialog title="Wirklich alles löschen?" onClose={() => setConfirm(false)}>
          <p>
            Tippen Sie <strong>LÖSCHEN</strong> ein, um alle Daten dieses Geräts zu entfernen.
          </p>
          <input className="input" aria-label="Bestätigung" value={word} onChange={(e) => setWord(e.target.value)} />
          <div className="row" style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>
              Abbrechen
            </button>
            <span className="spacer" />
            <button
              type="button"
              className="btn btn-coral"
              disabled={word !== "LÖSCHEN"}
              onClick={async () => {
                await resetAll();
                unlockedThisSession = false;
                go({ name: "start" });
              }}
            >
              Endgültig löschen
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/** "2026-11-29" → "29.11." */
function deDate(iso: string): string {
  const [, m, d] = iso.split("-");
  return m && d ? `${d}.${m}.` : iso;
}
