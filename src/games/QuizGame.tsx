/** Auswahl-Quiz, "Wo liegt das?" und Lückentext – gleicher Ablauf, unterschiedliche Aufgabenarten. */
import { useMemo, useState } from "react";
import { activityTasks } from "../engine/activity";
import { TaskView } from "../components/TaskView";
import { useStore } from "../platform/store";
import { StepDots, useOutcomeRecorder, useRoundRng, type GameProps } from "./common";

interface QuizConfig {
  templates?: string[];
  tasks?: string[];
  riddles?: string[];
  rounds: number;
}

export function QuizGame(props: GameProps<QuizConfig>) {
  const { rt, config, profile, settings, activity } = props;
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const progress = useStore.getState().profiles.find((p) => p.id === profile.id)?.progress[rt.module.id]?.objectives ?? {};
  const tasks = useMemo(
    () =>
      activityTasks(rt, progress, {
        templates: config.templates ?? [],
        tasks: config.tasks ?? [],
        riddles: config.riddles ?? [],
        rounds: config.rounds,
        difficulty: settings.difficulty,
        rng,
        now: Date.now(),
      }),
    // Aufgaben einmal pro Runde festlegen
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rt, activity.id],
  );
  const [i, setI] = useState(0);
  const task = tasks[i];
  if (!task) return <p>Für diese Aktivität gibt es keine Aufgaben.</p>;
  return (
    <div className="card">
      <div className="row row-between" style={{ marginBottom: 10 }}>
        <StepDots total={tasks.length} current={i} />
        <span className="small muted">
          {i + 1} / {tasks.length}
        </span>
      </div>
      <TaskView
        key={task.id + i}
        task={task}
        rt={rt}
        settings={settings}
        onResult={rec.record}
        nextLabel={i + 1 < tasks.length ? "Weiter" : "Fertig"}
        onNext={() => (i + 1 < tasks.length ? setI(i + 1) : props.onFinish(rec.result()))}
      />
    </div>
  );
}
