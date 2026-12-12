/** Startseite des Kindes: Abenteuer fortsetzen, Lernwelten, kurze Mission, Pass und Hütte. */
import { Illustration } from "../../assets/illustrations/Illustration";
import { BreakNote } from "../../components/BreakNote";
import { Companion } from "../../components/Companion";
import { Scenery } from "../../components/Scenery";
import { TopBar } from "../../components/TopBar";
import { href } from "../../app/router";
import { moduleCompletion, nextActivity } from "../../engine/progression/progression";
import { availableModules, getRuntime, useActiveProfile, useStore } from "../../platform/store";
import { currentModuleId, shouldSuggestBreak, statusCounts } from "../shared/learning";

export function Home() {
  const profile = useActiveProfile();
  const imported = useStore((s) => s.importedModules);
  if (!profile) return null;
  const modules = availableModules({ importedModules: imported });
  const now = Date.now();
  const curId = currentModuleId(profile, modules);
  const cur = modules.find((m) => m.id === curId) ?? modules[0];
  const curProgress = cur ? profile.progress[cur.id] : undefined;
  const last = cur && curProgress?.lastActivityId ? cur.chapters.flatMap((c) => c.activities.map((a) => ({ chapter: c, activity: a }))).find((x) => x.activity.id === curProgress.lastActivityId) : undefined;
  const lastDone = last ? Boolean(curProgress?.activities[last.activity.id]?.completedAt) : true;
  const next = cur ? (last && !lastDone ? last : nextActivity(cur, curProgress)) : null;
  const rt = cur ? getRuntime(cur) : undefined;
  const counts = rt ? statusCounts(rt, profile, now) : undefined;
  const due = counts ? counts.wiederholen.length : 0;
  const practiced = counts ? counts.uebung.length + counts.gut.length + counts.sicher.length + counts.wiederholen.length : 0;
  const stamps = profile.rewards.stamps.length;

  const tip = !practiced
    ? `Hallo ${profile.name}! Fang am besten mit „${next?.activity.title ?? "dem ersten Abenteuer"}“ an.`
    : due > 0
      ? `Hallo ${profile.name}! ${due} Sachen möchten wiederholt werden – das geht ganz schnell.`
      : next
        ? `Hallo ${profile.name}! Als Nächstes empfehle ich dir: „${next.activity.title}“.`
        : `Hallo ${profile.name}! Du hast alle Abenteuer geschafft. Eine kurze Mission hält dein Wissen frisch.`;

  return (
    <>
      <TopBar
        right={
          <a className="btn btn-ghost btn-icon" href={href({ name: "settings" })} aria-label="Einstellungen" title="Einstellungen">
            ⚙
          </a>
        }
      />
      <main className="page stack">
        <Companion text={tip} mood="happy" />
        {shouldSuggestBreak(profile, now) && <BreakNote minutes={profile.settings.dailyMinutes} />}

        <section className="home-hero">
          {next && cur ? (
            <a className="card card-button" href={href({ name: "play", moduleId: cur.id, activityId: next.activity.id })} style={{ textDecoration: "none", background: cur.theme.color, color: "#fff" }} data-testid="continue">
              <span className="tag tag-sun">{last && !lastDone ? "Weiterspielen" : "Nächstes Abenteuer"}</span>
              <div className="row" style={{ flexWrap: "nowrap", width: "100%" }}>
                <div style={{ flex: 1 }}>
                  <h2 style={{ color: "#fff", margin: "6px 0" }}>{next.activity.title}</h2>
                  <p style={{ margin: 0, opacity: 0.92 }}>
                    {cur.title} · {next.chapter.title}
                  </p>
                </div>
                <div style={{ background: "#fffaf1", borderRadius: 20, padding: 8 }}>
                  <Illustration id={next.activity.illustration ?? next.chapter.illustration ?? cur.theme.illustration} size={84} />
                </div>
              </div>
              <span className="btn btn-sun" style={{ marginTop: 6 }}>
                Los geht's →
              </span>
            </a>
          ) : (
            <div className="card">
              <h2>Alles geschafft!</h2>
              <p>Du hast alle Abenteuer dieser Lernwelt gespielt. Spiele sie gern noch einmal oder mach eine kurze Mission.</p>
            </div>
          )}
          <div className="stack">
            <a className="card card-button" href={href({ name: "practice", kind: "daily" })} style={{ textDecoration: "none" }} data-testid="daily">
              <div className="row" style={{ flexWrap: "nowrap" }}>
                <Illustration id="compass" size={56} />
                <div>
                  <h3 style={{ margin: 0 }}>Kurze Mission</h3>
                  <span className="muted small">ca. 5 Minuten · gemischte Aufgaben</span>
                </div>
              </div>
            </a>
            {due > 0 && (
              <a className="card card-button" href={href({ name: "practice", kind: "review" })} style={{ textDecoration: "none" }}>
                <div className="row" style={{ flexWrap: "nowrap" }}>
                  <Illustration id="clock" size={56} />
                  <div>
                    <h3 style={{ margin: 0 }}>Wiederholen</h3>
                    <span className="muted small">{due} Sachen sind wieder dran</span>
                  </div>
                </div>
              </a>
            )}
            {profile.customMissions.map((m) => (
              <a key={m.id} className="card card-button" href={href({ name: "practice", kind: "custom", id: m.id })} style={{ textDecoration: "none" }}>
                <div className="row" style={{ flexWrap: "nowrap" }}>
                  <Illustration id="letter" size={56} />
                  <div>
                    <h3 style={{ margin: 0 }}>{m.title}</h3>
                    <span className="muted small">Übungsauftrag · ca. {m.minutes} Min.</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>

        <section>
          <h2>Lernwelten</h2>
          <div className="grid">
            {modules.map((m) => {
              const c = moduleCompletion(m, profile.progress[m.id]);
              return (
                <a key={m.id} className="card card-button world-card" href={href({ name: "world", moduleId: m.id })} style={{ textDecoration: "none" }} data-world={m.id}>
                  <div className="art" style={{ background: m.theme.color, width: "100%" }}>
                    <div style={{ background: "#fffaf1", borderRadius: "50%", padding: 10 }}>
                      <Illustration id={m.theme.illustration} size={72} />
                    </div>
                  </div>
                  <div className="body" style={{ width: "100%" }}>
                    <h3 style={{ marginBottom: 2 }}>{m.title}</h3>
                    {m.subtitle && <p className="small muted">{m.subtitle}</p>}
                    <div className="progress" aria-label={`${c.done} von ${c.total} Abenteuern geschafft`}>
                      <span style={{ width: `${c.total ? (100 * c.done) / c.total : 0}%` }} />
                    </div>
                    <span className="small muted">
                      {c.done} von {c.total} Abenteuern
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        <section className="grid">
          <a className="card card-button" href={href({ name: "passport" })} style={{ textDecoration: "none" }} data-testid="passport-link">
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <Illustration id="book" size={56} />
              <div>
                <h3 style={{ margin: 0 }}>Entdeckerpass</h3>
                <span className="muted small">{stamps} Stempel gesammelt</span>
              </div>
            </div>
          </a>
          <a className="card card-button" href={href({ name: "hut" })} style={{ textDecoration: "none" }}>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <Illustration id="castle" size={56} />
              <div>
                <h3 style={{ margin: 0 }}>Entdeckerhütte</h3>
                <span className="muted small">{profile.rewards.items.length} Sammelstücke</span>
              </div>
            </div>
          </a>
        </section>
      </main>
      <Scenery height={120} />
    </>
  );
}
