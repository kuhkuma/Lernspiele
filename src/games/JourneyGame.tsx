/**
 * Virtuelle Reise (Entdeckerzug): Der Zug fährt animiert von Station zu Station.
 * An jeder Station: Wissenskarte → kleine Aufgabe → Stempel. Jederzeit unterbrechbar, wird fortgesetzt.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { MapView, projector } from "../components/MapView";
import { Companion } from "../components/Companion";
import { TaskView } from "../components/TaskView";
import { difficultyFor } from "../engine/adaptive/mastery";
import { taskFromTemplate, type Task } from "../engine/tasks";
import { useStore } from "../platform/store";
import { sfx } from "../services/audio";
import type { Entity, MapAsset } from "../schemas/module";
import { EntityCard, objectivesOfEntity } from "./ExploreGames";
import { useOutcomeRecorder, useRoundRng, type GameProps } from "./common";

interface JourneyConfig {
  mapId: string;
  stations: string[];
  stationTemplates: string[];
  fields: { field: string; label: string }[];
  intro: string;
}

type Phase = "intro" | "travel" | "card" | "task" | "stamp" | "end";

function stationPoint(map: MapAsset, e: Entity): [number, number] {
  const proj = projector(map);
  if (e.marker) return proj(e.marker.lat, e.marker.lon);
  const r = map.regions.find((x) => x.id === e.map?.regionId);
  return r?.labelPoint ?? [0, 0];
}

function TrainIcon({ x, y, s, flip }: { x: number; y: number; s: number; flip: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (flip ? -1 : 1)} ${s})`} pointerEvents="none">
      <g transform="translate(-22 -30)" stroke="#2b3a3a" strokeWidth="2" strokeLinejoin="round">
        <rect x="2" y="10" width="24" height="14" rx="3" fill="#e8664a" />
        <rect x="6" y="13" width="7" height="6" rx="1.5" fill="#cfe9f6" />
        <rect x="15" y="13" width="7" height="6" rx="1.5" fill="#cfe9f6" />
        <path d="M26 15h10a4 4 0 0 1 4 4v5H26z" fill="#1f5e5b" />
        <rect x="30" y="7" width="5" height="8" fill="#a9b4b3" />
        <circle cx="9" cy="26" r="3.5" fill="#f2b134" />
        <circle cx="21" cy="26" r="3.5" fill="#f2b134" />
        <circle cx="34" cy="26" r="3.5" fill="#f2b134" />
      </g>
    </g>
  );
}

export function JourneyGame(props: GameProps<JourneyConfig>) {
  const { rt, config, activity, profile, settings } = props;
  const map = rt.maps.get(config.mapId);
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const setJourney = useStore((s) => s.setJourney);
  const grantStamp = useStore((s) => s.grantStamp);
  const markSeen = useStore((s) => s.markSeen);
  const saved = profile.progress[rt.module.id]?.journeys[activity.id];
  const startIndex = saved && saved.index < config.stations.length ? saved.index : 0;
  const [index, setIndex] = useState(startIndex);
  const [visited, setVisited] = useState<string[]>(saved?.visited ?? []);
  const [phase, setPhase] = useState<Phase>(startIndex === 0 ? "intro" : "card");
  const [trainPos, setTrainPos] = useState<[number, number] | null>(null);
  const [gotStamp, setGotStamp] = useState(false);
  const raf = useRef<number | undefined>(undefined);

  const stations = useMemo(() => config.stations.map((id) => rt.entities.get(id)).filter((e): e is Entity => Boolean(e)), [config.stations, rt]);
  const station = stations[index];

  const task: Task | null = useMemo(() => {
    if (!station) return null;
    const tplId = config.stationTemplates[index % config.stationTemplates.length] as string;
    const tpl = rt.templates.get(tplId);
    if (!tpl) return null;
    const p = useStore.getState().profiles.find((x) => x.id === profile.id)?.progress[rt.module.id]?.objectives ?? {};
    const d = settings.difficulty === "auto" ? difficultyFor(p[rt.objectiveId(tpl.objective, station.id)]) : settings.difficulty;
    return taskFromTemplate(rt, tpl, station, d, rng);
  }, [station, index, config.stationTemplates, rt, rng, profile.id, settings.difficulty]);

  // Zug fahren lassen
  useEffect(() => {
    if (!map || !station) return;
    const to = stationPoint(map, station);
    const prev = stations[index - 1];
    const from = phase === "travel" && prev ? stationPoint(map, prev) : to;
    if (phase !== "travel") {
      if (!trainPos) setTrainPos(to);
      return;
    }
    const reduced = settings.reducedMotion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTrainPos(to);
      setPhase("card");
      return;
    }
    const t0 = performance.now();
    const dur = 1600;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      setTrainPos([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]);
      if (k < 1) raf.current = requestAnimationFrame(step);
      else setPhase("card");
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index, map, station]);

  useEffect(() => {
    if (phase === "card" && station) markSeen(rt.module.id, objectivesOfEntity(rt, station.id));
  }, [phase, station, rt, markSeen]);

  if (!map || !station) return <p>Reise nicht verfügbar.</p>;

  const finishStation = () => {
    const gained = grantStamp(rt.module.id, station.id);
    setGotStamp(gained);
    sfx("stamp");
    const v = visited.includes(station.id) ? visited : [...visited, station.id];
    setVisited(v);
    setJourney(rt.module.id, activity.id, { index: index + 1, visited: v });
    setPhase("stamp");
  };
  const nextStation = () => {
    if (index + 1 >= stations.length) {
      setJourney(rt.module.id, activity.id, { index: stations.length, visited });
      props.onFinish(rec.result());
      return;
    }
    setIndex(index + 1);
    setPhase("travel");
  };

  const prev = stations[index - 1];
  const flip = Boolean(prev && trainPos && stationPoint(map, station)[0] < stationPoint(map, prev)[0]);
  const showJourneyMap = !(phase === "task" && task?.kind === "map");

  return (
    <div className="stack">
      <div className="card card-tight row">
        <span className="tag">
          Station {index + 1} von {stations.length}: {phase === "intro" ? "Abfahrt" : station.name}
        </span>
        <span className="tag tag-coral">Stempel: {visited.length}</span>
        <span className="spacer" />
        <span className="small muted">Du kannst jederzeit aufhören – der Zug wartet hier auf dich.</span>
      </div>
      <div className="grid-2" style={{ alignItems: "start" }}>
        {showJourneyMap && (
          <MapView
            map={map}
            ariaLabel={`Reisekarte ${map.title}`}
            height="min(66vh, 620px)"
            focus={phase === "intro" ? undefined : [station.map?.regionId ?? "", ...(prev && phase === "travel" ? [prev.map?.regionId ?? ""] : [])]}
            regionClass={(rid) => {
              const e = stations.find((s) => s.map?.regionId === rid);
              if (!e) return map.id === "europa" && rid !== "DE" ? "is-dim" : rid === "DE" ? "is-focus" : undefined;
              if (e.id === station.id && phase !== "intro") return "is-active";
              if (visited.includes(e.id)) return "is-visited";
              return undefined;
            }}
            labelFor={(rid) => {
              if (rid === "DE" && map.id === "europa") return "Deutschland";
              const e = stations.find((s) => s.map?.regionId === rid);
              return e && (visited.includes(e.id) || (e.id === station.id && phase !== "intro" && phase !== "travel")) ? e.name : undefined;
            }}
            markers={stations.flatMap((e) =>
              e.marker && (visited.includes(e.id) || (e.id === station.id && phase !== "travel" && phase !== "intro")) ? [{ id: e.id, lat: e.marker.lat, lon: e.marker.lon, kind: "capital" as const }] : [],
            )}
            overlay={({ scale }) => (
              <>
                <polyline
                  points={stations
                    .slice(0, Math.max(1, index + (phase === "travel" ? 0 : 1)))
                    .map((e) => stationPoint(map, e).join(","))
                    .concat(trainPos ? [trainPos.join(",")] : [])
                    .join(" ")}
                  fill="none"
                  stroke="#7a5638"
                  strokeWidth={3 * scale}
                  strokeDasharray={`${6 * scale} ${4 * scale}`}
                  strokeLinecap="round"
                />
                {trainPos && <TrainIcon x={trainPos[0]} y={trainPos[1]} s={scale * 1.15} flip={flip} />}
              </>
            )}
          />
        )}
        <div className="stack" style={showJourneyMap ? undefined : { gridColumn: "1 / -1" }}>
          {phase === "intro" && (
            <>
              <Companion text={config.intro} mood="cheer" />
              <button type="button" className="btn btn-sun btn-big" onClick={() => setPhase("travel")}>
                Einsteigen und losfahren 🚂
              </button>
            </>
          )}
          {phase === "travel" && <Companion text={`Nächster Halt: ${station.name}!`} mood="happy" />}
          {phase === "card" && (
            <>
              <EntityCard entity={station} fields={config.fields} accessible={settings.accessibleColors} />
              <button type="button" className="btn btn-sun btn-big" onClick={() => (task ? setPhase("task") : finishStation())}>
                Zur Stationsaufgabe →
              </button>
            </>
          )}
          {phase === "task" && task && (
            <div className="card">
              <TaskView task={task} rt={rt} settings={settings} onResult={rec.record} onNext={finishStation} nextLabel="Stempel holen" mapHeight="min(56vh, 520px)" />
            </div>
          )}
          {phase === "stamp" && (
            <div className="card center stack">
              <div className="stamp got" style={{ width: 150, margin: "0 auto", fontSize: "1em" }} aria-hidden="true">
                <strong>{station.name}</strong>
                <span>✓ besucht</span>
              </div>
              <p style={{ fontWeight: 700 }}>{gotStamp ? `Neuer Stempel für deinen Entdeckerpass: ${station.name}!` : `Stempel ${station.name} – den hast du schon. Gute Wiederholung!`}</p>
              <button type="button" className="btn btn-sun btn-big" onClick={nextStation}>
                {index + 1 >= stations.length ? "Reise beenden" : "Weiterfahren"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
