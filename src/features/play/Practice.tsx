/** Kurze Missionen: tägliche Mischung, fällige Wiederholungen und Übungsaufträge der Eltern. */
import { useMemo, useState } from "react";
import { Companion } from "../../components/Companion";
import { BreakNote } from "../../components/BreakNote";
import { TaskView } from "../../components/TaskView";
import { TopBar } from "../../components/TopBar";
import { href } from "../../app/router";
import { scheduleTasks } from "../../engine/adaptive/scheduler";
import { createRng } from "../../engine/random";
import type { Task } from "../../engine/tasks";
import { StepDots } from "../../games/common";
import { availableModules, getRuntime, useActiveProfile, useStore } from "../../platform/store";
import { sfx } from "../../services/audio";
import { currentModuleId, shouldSuggestBreak, statusCounts } from "../shared/learning";

export function Practice({ kind, id }: { kind: "daily" | "review" | "custom"; id?: string | undefined }) {
  const profile = useActiveProfile();
  const record = useStore((s) => s.recordOutcome);
  const countMission = useStore((s) => s.countMission);
  const imported = useStore((s) => s.importedModules);
  const [i, setI] = useState(0);
  const [stats, setStats] = useState({ total: 0, independent: 0 });

  const plan = useMemo(() => {
    if (!profile) return null;
    const modules = availableModules({ importedModules: imported });
    const now = Date.now();
    const rng = createRng(Math.floor(Math.random() * 1e9));
    if (kind === "custom") {
      const mission = profile.customMissions.find((m) => m.id === id);
      const mod = mission && modules.find((m) => m.id === mission.moduleId);
      if (!mission || !mod) return { title: "Übungsauftrag", tasks: [] as Task[], moduleId: "" };
      const rt = getRuntime(mod);
      const count = Math.max(4, Math.round(mission.minutes * 1.3));
      return { title: mission.title, moduleId: mod.id, tasks: scheduleTasks(rt, profile.progress[mod.id]?.objectives ?? {}, { count, now, rng, objectiveIds: mission.objectiveIds, difficulty: profile.settings.difficulty }) };
    }
    const modId = currentModuleId(profile, modules);
    const mod = modules.find((m) => m.id === modId);
    if (!mod) return { title: "Mission", tasks: [] as Task[], moduleId: "" };
    const rt = getRuntime(mod);
    const progress = profile.progress[mod.id]?.objectives ?? {};
    if (kind === "review") {
      const c = statusCounts(rt, profile, now);
      const ids = [...c.wiederholen, ...c.uebung];
      return { title: "Wiederholen", moduleId: mod.id, tasks: ids.length ? scheduleTasks(rt, progress, { count: Math.min(8, Math.max(4, ids.length)), now, rng, objectiveIds: ids, difficulty: profile.settings.difficulty }) : [] };
    }
    let tasks = scheduleTasks(rt, progress, { count: 6, now, rng, difficulty: profile.settings.difficulty });
    if (tasks.length < 6) tasks = [...tasks, ...scheduleTasks(rt, progress, { count: 6 - tasks.length, now, rng, includeNew: true, coreOnly: true, difficulty: profile.settings.difficulty })];
    return { title: `Kurze Mission: ${mod.title}`, moduleId: mod.id, tasks };
  }, [kind, id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!profile || !plan) return null;
  const mod = availableModules({ importedModules: imported }).find((m) => m.id === plan.moduleId);
  const task = plan.tasks[i];
  const done = i >= plan.tasks.length;

  return (
    <>
      <TopBar back={{ name: "home" }} title={plan.title} />
      <main className="page page-narrow" style={{ maxWidth: 980 }}>
        {plan.tasks.length === 0 || !mod ? (
          <div className="card stack">
            <Companion text="Gerade gibt es hier nichts zu üben. Spiele ein Abenteuer in einer Lernwelt – danach stelle ich dir Missionen zusammen." />
            <a className="btn" href={href({ name: "home" })}>
              Zur Startseite
            </a>
          </div>
        ) : done ? (
          <div className="card stack center" data-testid="practice-done">
            <h2>Mission erfüllt!</h2>
            <Companion
              mood="cheer"
              text={
                stats.independent === stats.total
                  ? `Alle ${stats.total} Aufgaben ganz allein gelöst – stark!`
                  : `${stats.independent} von ${stats.total} Aufgaben allein gelöst. Was noch schwer war, kommt bald wieder dran.`
              }
            />
            {shouldSuggestBreak(profile) && <BreakNote minutes={profile.settings.dailyMinutes} />}
            <a className="btn btn-sun btn-big" href={href({ name: "home" })}>
              Zurück zur Startseite
            </a>
          </div>
        ) : task ? (
          <div className="card">
            <div className="row row-between" style={{ marginBottom: 10 }}>
              <StepDots total={plan.tasks.length} current={i} />
              <span className="small muted">
                {i + 1} / {plan.tasks.length}
              </span>
            </div>
            <TaskView
              key={task.id + i}
              task={task}
              rt={getRuntime(mod)}
              settings={profile.settings}
              onResult={(o) => {
                record(mod.id, o);
                setStats((s) => ({ total: s.total + 1, independent: s.independent + (o.correct && o.firstTry && o.hintsUsed === 0 ? 1 : 0) }));
              }}
              onNext={() => {
                if (i + 1 >= plan.tasks.length) {
                  countMission();
                  sfx("reward");
                }
                setI(i + 1);
              }}
            />
          </div>
        ) : null}
      </main>
    </>
  );
}
