/** Missionssequenzen (Postbote, Schatzsuche, Abschlussreise): eine kleine Geschichte mit mehreren Aufgaben. */
import { useMemo, useState } from "react";
import { Illustration } from "../assets/illustrations/Illustration";
import { Companion } from "../components/Companion";
import { TaskView } from "../components/TaskView";
import { activityTasks } from "../engine/activity";
import { taskFromFixed, taskFromRiddle, taskFromTemplate, type Task } from "../engine/tasks";
import { difficultyFor } from "../engine/adaptive/mastery";
import { useStore } from "../platform/store";
import { StepDots, useOutcomeRecorder, useRoundRng, type GameProps } from "./common";

type Step = { template: string; entity: string } | { task: string } | { riddle: string };
interface MissionConfig {
  theme: "post" | "journey" | "treasure";
  intro: string;
  outro: string;
  steps: Step[];
  adaptive?: { templates: string[]; count: number };
}

const THEME = {
  post: { art: "letter", alt: "parcel", step: "Sendung" },
  journey: { art: "train", alt: "map", step: "Ziel" },
  treasure: { art: "treasure", alt: "key", step: "Rätsel" },
} as const;

export function MissionGame(props: GameProps<MissionConfig>) {
  const { rt, config, activity, profile, settings } = props;
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const tasks = useMemo(() => {
    const progress = useStore.getState().profiles.find((p) => p.id === profile.id)?.progress[rt.module.id]?.objectives ?? {};
    const diff = (oid: string) => (settings.difficulty === "auto" ? difficultyFor(progress[oid]) : settings.difficulty);
    const fixed: Task[] = config.steps.flatMap((s) => {
      if ("template" in s) {
        const tpl = rt.templates.get(s.template);
        const e = rt.entities.get(s.entity);
        return tpl && e ? [taskFromTemplate(rt, tpl, e, diff(rt.objectiveId(tpl.objective, e.id)), rng)] : [];
      }
      if ("task" in s) {
        const t = rt.module.tasks.find((x) => x.id === s.task);
        return t ? [taskFromFixed(t, rng)] : [];
      }
      const r = rt.module.riddles.find((x) => x.id === s.riddle);
      return r ? [taskFromRiddle(rt, r, diff(r.objective), rng)] : [];
    });
    const used = new Set(fixed.map((t) => t.objectiveId));
    const extra = config.adaptive
      ? activityTasks(rt, progress, { templates: config.adaptive.templates, rounds: config.adaptive.count + fixed.length, difficulty: settings.difficulty, rng, now: Date.now() })
          .filter((t) => !used.has(t.objectiveId))
          .slice(0, config.adaptive.count)
      : [];
    return [...fixed, ...extra];
  }, [rt, config, rng, profile.id, settings.difficulty]);

  const [i, setI] = useState(-1);
  const theme = THEME[config.theme];
  const task = tasks[i];

  if (i === -1)
    return (
      <div className="card stack" style={{ maxWidth: 720, margin: "0 auto" }}>
        <div className="row" style={{ justifyContent: "center", gap: 24 }}>
          <Illustration id={theme.art} size={96} />
          <Illustration id={theme.alt} size={80} />
        </div>
        <Companion text={config.intro} mood="cheer" />
        <p className="center muted">{tasks.length} Aufgaben warten auf dich.</p>
        <button type="button" className="btn btn-sun btn-big" onClick={() => setI(0)}>
          Mission starten →
        </button>
      </div>
    );
  if (i >= tasks.length)
    return (
      <div className="card stack center" style={{ maxWidth: 720, margin: "0 auto" }}>
        <Illustration id={config.theme === "treasure" ? "treasure" : config.theme === "post" ? "parcel" : "star"} size={110} />
        <Companion text={config.outro} mood="cheer" />
        <button type="button" className="btn btn-sun btn-big" onClick={() => props.onFinish(rec.result())}>
          Belohnung abholen →
        </button>
      </div>
    );
  if (!task) return null;
  return (
    <div className="card">
      <div className="row row-between" style={{ marginBottom: 10 }}>
        <div className="row" style={{ gap: 8 }}>
          <Illustration id={i % 2 ? theme.alt : theme.art} size={40} />
          <strong>
            {theme.step} {i + 1} von {tasks.length}
          </strong>
        </div>
        <StepDots total={tasks.length} current={i} />
      </div>
      <TaskView key={task.id + i} task={task} rt={rt} settings={settings} onResult={rec.record} onNext={() => setI(i + 1)} />
    </div>
  );
}
