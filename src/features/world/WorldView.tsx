/** Lernwelt: Kapitel als Reiseweg, Abenteuer pro Kapitel, Lernstand je Themengruppe, Quellen. */
import { Illustration } from "../../assets/illustrations/Illustration";
import { Companion } from "../../components/Companion";
import { Stars, TopBar } from "../../components/TopBar";
import { href } from "../../app/router";
import { chapterDone, chapterUnlocked, isActivityDone } from "../../engine/progression/progression";
import { groupSummary } from "../../engine/rewards/rewards";
import { getModule, getRuntime, useActiveProfile, useStore } from "../../platform/store";

export function WorldView({ moduleId }: { moduleId: string }) {
  const profile = useActiveProfile();
  useStore((s) => s.importedModules);
  const m = getModule(moduleId);
  if (!profile) return null;
  if (!m)
    return (
      <>
        <TopBar back={{ name: "home" }} title="Lernwelt" />
        <main className="page">
          <p>Diese Lernwelt gibt es nicht (mehr).</p>
        </main>
      </>
    );
  const p = profile.progress[m.id];
  const rt = getRuntime(m);
  const groups = groupSummary(rt, p?.objectives ?? {}, Date.now()).filter((g) => g.total > 0);
  const hasCert = profile.rewards.certificates.some((c) => c.moduleId === m.id);

  return (
    <>
      <TopBar back={{ name: "home" }} title={m.title} />
      <main className="page stack">
        <section className="world-hero" style={{ background: m.theme.color }}>
          <div className="row" style={{ flexWrap: "nowrap", alignItems: "center" }}>
            <div style={{ flex: 1 }}>
              <h1>{m.title}</h1>
              {m.subtitle && <p style={{ fontSize: "1.1em" }}>{m.subtitle}</p>}
            </div>
            <div style={{ background: "#fffaf1", borderRadius: "50%", padding: 12 }}>
              <Illustration id={m.theme.illustration} size={88} />
            </div>
          </div>
        </section>
        {m.companionIntro && <Companion text={m.companionIntro} />}
        {hasCert && (
          <a className="btn btn-sun" href={href({ name: "certificate", moduleId: m.id })}>
            Deine Entdeckerurkunde ansehen
          </a>
        )}
        <div className="grid-2" style={{ alignItems: "start", gridTemplateColumns: "minmax(0, 2fr) minmax(260px, 1fr)" }}>
          <section className="chapters" aria-label="Kapitel">
            {m.chapters.map((c, ci) => {
              const open = chapterUnlocked(m, p, c);
              const done = chapterDone(p, c);
              return (
                <div key={c.id} className="card" style={{ position: "relative", opacity: open ? 1 : 0.75 }} data-chapter={c.id}>
                  <span className={`chapter-dot ${done ? "done" : open ? "open" : ""}`} aria-hidden="true">
                    {done ? "✓" : ci + 1}
                  </span>
                  <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
                    {c.illustration && <Illustration id={c.illustration} size={52} />}
                    <div style={{ flex: 1 }}>
                      <h3 style={{ marginBottom: 2 }}>
                        {c.title} {!c.required && <span className="tag tag-sun">Zusatzwissen</span>}
                      </h3>
                      <p className="small muted" style={{ marginBottom: 8 }}>
                        {open ? c.description : `Wird frei, wenn du im Kapitel „${m.chapters.find((x) => c.unlockAfter.includes(x.id))?.title ?? "davor"}“ mindestens die Hälfte geschafft hast.`}
                      </p>
                    </div>
                  </div>
                  <div className="stack" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {c.activities.map((a) => {
                      const ap = p?.activities[a.id];
                      return (
                        <a
                          key={a.id}
                          className="activity-row"
                          href={open ? href({ name: "play", moduleId: m.id, activityId: a.id }) : undefined}
                          aria-disabled={!open}
                          style={{ textDecoration: "none", color: "inherit", ...(open ? {} : { opacity: 0.55, cursor: "not-allowed" }) }}
                          data-activity={a.id}
                        >
                          <Illustration id={a.illustration ?? c.illustration ?? "star"} size={44} />
                          <span style={{ flex: 1 }}>
                            <strong>{a.title}</strong>
                            {a.subtitle && (
                              <>
                                <br />
                                <span className="small muted">{a.subtitle}</span>
                              </>
                            )}
                          </span>
                          <span className="small muted" style={{ whiteSpace: "nowrap" }}>
                            ~{a.estimatedMinutes} Min.
                          </span>
                          {isActivityDone(p, a.id) ? <Stars n={ap?.bestStars ?? 1} /> : open ? <span className="tag">Neu</span> : <span aria-label="gesperrt">🔒</span>}
                        </a>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
          <aside className="card stack" aria-label="Dein Lernstand">
            <h3>Dein Lernstand</h3>
            {groups.map((g) => (
              <div key={g.group.id}>
                <div className="row row-between small" style={{ gap: 6 }}>
                  <strong>{g.group.label}</strong>
                  <span>
                    {g.learned}/{g.total}
                  </span>
                </div>
                <div className="progress" aria-label={`${g.group.label}: ${g.learned} von ${g.total} gelernt`}>
                  <span style={{ width: `${(100 * g.learned) / g.total}%` }} />
                </div>
                {g.due > 0 && <span className="small tag tag-sun">{g.due} zum Wiederholen</span>}
              </div>
            ))}
            <p className="small muted" style={{ margin: 0 }}>
              „Gelernt“ heißt: mehrmals selbstständig richtig gelöst.
            </p>
            <a className="small" href={href({ name: "sources", moduleId: m.id })}>
              Quellen und Lizenzen
            </a>
          </aside>
        </div>
      </main>
    </>
  );
}

export function SourcesView({ moduleId }: { moduleId: string }) {
  const m = getModule(moduleId);
  return (
    <>
      <TopBar back={{ name: "world", moduleId }} title="Quellen und Lizenzen" />
      <main className="page page-narrow">
        {m ? (
          <div className="card stack">
            <h2>{m.title}</h2>
            <p>
              Inhalte: {m.license.content} · Autor: {m.license.author}
              {m.license.maps && (
                <>
                  <br />
                  Karten: {m.license.maps}
                </>
              )}
            </p>
            <table className="simple">
              <thead>
                <tr>
                  <th>Quelle</th>
                  <th>Herausgeber</th>
                  <th>Lizenz</th>
                </tr>
              </thead>
              <tbody>
                {m.sources.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.title}
                      {s.url && (
                        <>
                          <br />
                          <span className="small muted" style={{ wordBreak: "break-all" }}>
                            {s.url}
                          </span>
                        </>
                      )}
                    </td>
                    <td>{s.publisher}</td>
                    <td>{s.license ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small muted">Adressen werden bewusst nur als Text angezeigt – im Spielbereich gibt es keine Links nach außen.</p>
          </div>
        ) : (
          <p>Modul nicht gefunden.</p>
        )}
      </main>
    </>
  );
}
