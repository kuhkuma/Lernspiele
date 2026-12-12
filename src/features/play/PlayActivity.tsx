/** Rahmen für ein Abenteuer: Spiel laden, Konfiguration prüfen, Ergebnis und Belohnungen zeigen. */
import { useEffect, useMemo, useState } from "react";
import { Illustration } from "../../assets/illustrations/Illustration";
import { BreakNote } from "../../components/BreakNote";
import { Companion } from "../../components/Companion";
import { Stars, TopBar } from "../../components/TopBar";
import { href } from "../../app/router";
import { starsFor } from "../../engine/activity";
import { chapterUnlocked, nextActivity } from "../../engine/progression/progression";
import type { RewardGain } from "../../engine/rewards/rewards";
import { getModule, getRuntime, useActiveProfile, useStore } from "../../platform/store";
import { sfx } from "../../services/audio";
import { stopSpeaking } from "../../services/speech";
import type { GameResult } from "../../games/common";
import { GAME_COMPONENTS, parseConfig } from "../../games/registry";
import type { LearningModule } from "../../schemas/module";
import { shouldSuggestBreak } from "../shared/learning";

/** Konfiguration je Abenteuer nur einmal prüfen: ein stabiles Objekt verhindert, dass Spiele sich mitten in der Runde neu mischen. */
const configCache = new WeakMap<object, ReturnType<typeof parseConfig>>();
function cachedConfig(activity: { gameType: string; config: unknown }) {
  let c = configCache.get(activity);
  if (!c) {
    c = parseConfig(activity.gameType, activity.config);
    configCache.set(activity, c);
  }
  return c;
}

export function PlayActivity({ moduleId, activityId }: { moduleId: string; activityId: string }) {
  const profile = useActiveProfile();
  useStore((s) => s.importedModules);
  const completeActivity = useStore((s) => s.completeActivity);
  const setLast = useStore((s) => s.setLastActivity);
  const m = getModule(moduleId);
  const found = useMemo(() => {
    if (!m) return null;
    for (const c of m.chapters) for (const a of c.activities) if (a.id === activityId) return { chapter: c, activity: a };
    return null;
  }, [m, activityId]);
  const [result, setResult] = useState<{ stars: number; gain: RewardGain; r: GameResult } | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (m && found) setLast(m.id, activityId);
    return () => stopSpeaking();
  }, [m, found, activityId, setLast]);

  if (!profile) return null;
  if (!m || !found)
    return (
      <>
        <TopBar back={{ name: "home" }} title="Abenteuer" />
        <main className="page">
          <p>Dieses Abenteuer gibt es nicht.</p>
        </main>
      </>
    );
  const { chapter, activity } = found;
  const rt = getRuntime(m);
  const unlocked = chapterUnlocked(m, profile.progress[m.id], chapter);
  const parsed = cachedConfig(activity);
  const Game = GAME_COMPONENTS[activity.gameType];

  const finish = (r: GameResult) => {
    const stars = r.stars ?? starsFor(r.independent, r.total);
    const gain = completeActivity(m.id, activity.id, stars);
    sfx("reward");
    setResult({ stars, gain, r });
  };

  return (
    <>
      <TopBar back={{ name: "world", moduleId: m.id }} title={m.title} />
      <main className="page">
        <div className="game-head">
          <Illustration id={activity.illustration ?? chapter.illustration ?? m.theme.illustration} size={52} />
          <div>
            <h1>{activity.title}</h1>
            <span className="small muted">{chapter.title}</span>
          </div>
        </div>
        {!unlocked ? (
          <div className="card">
            <p>Dieses Kapitel ist noch nicht freigeschaltet. Spiele zuerst die Abenteuer im Kapitel davor.</p>
            <a className="btn" href={href({ name: "world", moduleId: m.id })}>
              Zur Lernwelt
            </a>
          </div>
        ) : !parsed.ok || !Game ? (
          <div className="card">
            <p>Dieses Abenteuer kann nicht gestartet werden: {parsed.ok ? "Spielart fehlt" : parsed.error}</p>
          </div>
        ) : result ? (
          <ResultView m={m} result={result} onReplay={() => { setResult(null); setRound(round + 1); }} activityId={activity.id} />
        ) : (
          <Game key={round} rt={rt} chapter={chapter} activity={activity} config={parsed.config as Record<string, unknown>} profile={profile} settings={profile.settings} onFinish={finish} />
        )}
      </main>
    </>
  );
}

function ResultView({ m, result, onReplay, activityId }: { m: LearningModule; result: { stars: number; gain: RewardGain; r: GameResult }; onReplay: () => void; activityId: string }) {
  const profile = useActiveProfile();
  if (!profile) return null;
  const next = nextActivity(m, profile.progress[m.id]);
  const items = result.gain.items.map((k) => m.rewards.items.find((i) => `${m.id}/${i.id}` === k)).filter(Boolean);
  const badges = result.gain.badges.map((k) => m.rewards.badges.find((b) => `${m.id}/${b.id}` === k || b.id === k)).filter(Boolean);
  const { total, independent } = result.r;
  const text =
    total === 0
      ? "Prima entdeckt! Jetzt weißt du schon eine Menge mehr."
      : independent === total
        ? `Wow! Alle ${total} Aufgaben hast du ganz allein gelöst.`
        : `${independent} von ${total} Aufgaben hast du ganz allein gelöst. Den Rest übst du bald noch einmal – so wird es immer leichter.`;
  return (
    <div className="stack" style={{ maxWidth: 760, margin: "0 auto" }} data-testid="result">
      <div className="card center stack">
        <h2>Abenteuer geschafft!</h2>
        <div style={{ fontSize: "2.6rem" }}>
          <Stars n={result.stars} />
        </div>
        <Companion text={text} mood="cheer" />
      </div>
      {(items.length > 0 || badges.length > 0 || result.gain.certificate) && (
        <div className="card stack">
          <h3>Neu für dich</h3>
          <div className="row" style={{ gap: 16 }}>
            {items.map((i) => (
              <div key={i!.id} className="center" style={{ width: 120 }}>
                <Illustration id={i!.illustration} size={72} />
                <div style={{ fontWeight: 800 }}>{i!.name}</div>
                <div className="small muted">für deine Hütte</div>
              </div>
            ))}
            {badges.map((b) => (
              <div key={b!.id} className="center" style={{ width: 140 }}>
                <div style={{ background: "#fdebc0", borderRadius: "50%", padding: 10, display: "inline-block" }}>
                  <Illustration id={b!.illustration} size={64} />
                </div>
                <div style={{ fontWeight: 800 }}>Abzeichen: {b!.name}</div>
              </div>
            ))}
          </div>
          {result.gain.certificate && (
            <a className="btn btn-sun btn-big" href={href({ name: "certificate", moduleId: m.id })}>
              Deine Entdeckerurkunde ansehen 🎉
            </a>
          )}
        </div>
      )}
      {shouldSuggestBreak(profile) && <BreakNote minutes={profile.settings.dailyMinutes} />}
      <div className="row">
        <button type="button" className="btn btn-ghost" onClick={onReplay}>
          Nochmal spielen
        </button>
        <a className="btn btn-ghost" href={href({ name: "world", moduleId: m.id })}>
          Zur Lernwelt
        </a>
        <span className="spacer" />
        {next && next.activity.id !== activityId && (
          <a className="btn btn-sun btn-big" href={href({ name: "play", moduleId: m.id, activityId: next.activity.id })}>
            Weiter: {next.activity.title} →
          </a>
        )}
      </div>
    </div>
  );
}
