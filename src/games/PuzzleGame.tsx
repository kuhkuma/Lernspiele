/**
 * Kartenpuzzle: Gebiete per Ziehen (oder Antippen von Teil und Platz) einsetzen.
 * Magnet: In der Nähe des richtigen Platzes rastet das Teil ein. Falsche Teile springen zurück.
 * Schwierigkeit: Anfänger sehen alle Umrisse, Fortgeschrittene nur die Gesamtform, Experten fast nichts.
 */
import { useMemo, useRef, useState } from "react";
import { MapView, pathBBox } from "../components/MapView";
import { SpeakButton } from "../components/SpeakButton";
import { difficultyFor } from "../engine/adaptive/mastery";
import { shuffle } from "../engine/random";
import { useStore } from "../platform/store";
import { sfx } from "../services/audio";
import type { Entity } from "../schemas/module";
import { useOutcomeRecorder, useRoundRng, type GameProps } from "./common";

interface PuzzleConfig {
  mapId: string;
  pool: { kinds: string[]; ids?: string[] };
  objective: string;
}

export function PuzzleGame(props: GameProps<PuzzleConfig>) {
  const { rt, config, activity, profile, settings } = props;
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const map = rt.maps.get(config.mapId);
  const pieces = useMemo(() => shuffle(rt.entitiesOfPool(config.pool).filter((e) => e.map?.mapId === config.mapId), rng), [rt, config, rng]);
  const level = useMemo(() => {
    if (settings.difficulty !== "auto") return settings.difficulty;
    const obj = useStore.getState().profiles.find((p) => p.id === profile.id)?.progress[rt.module.id]?.objectives ?? {};
    const boxes = pieces.map((e) => difficultyFor(obj[rt.objectiveId(config.objective, e.id)]));
    const adv = boxes.filter((b) => b !== "anfaenger").length;
    return adv > pieces.length * 0.7 ? (boxes.filter((b) => b === "experte").length > pieces.length * 0.7 ? "experte" : "fortgeschritten") : "anfaenger";
  }, [settings.difficulty, pieces, profile.id, rt, config.objective]);
  const magnet = level === "anfaenger" ? 26 : level === "fortgeschritten" ? 18 : 14;

  const [placed, setPlaced] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [bounce, setBounce] = useState<string | null>(null);
  const [hintSlot, setHintSlot] = useState<string | null>(null);
  const [msg, setMsg] = useState("Ziehe ein Teil auf die Karte – oder tippe ein Teil an und dann den Platz.");
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  const svg = useRef<SVGSVGElement | null>(null);
  const dragStart = useRef<{ id: string; x: number; y: number; active: boolean } | null>(null);

  if (!map) return <p>Karte fehlt.</p>;
  const regionOf = (e: Entity) => map.regions.find((r) => r.id === e.map?.regionId);
  const remaining = pieces.filter((p) => !placed.has(p.id));
  const hidden = new Set(remaining.map((p) => p.map?.regionId as string));

  const toSvg = (cx: number, cy: number): [number, number] | null => {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!el || !m) return null;
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return [p.x, p.y];
  };
  const unitPx = () => svg.current?.getScreenCTM()?.a ?? 1;

  const attempt = (pieceId: string, slotRegion: string | null, at?: [number, number] | null) => {
    const e = rt.entities.get(pieceId) as Entity;
    const r = regionOf(e);
    if (!r) return;
    let ok = slotRegion === r.id;
    if (!ok && at && r.labelPoint) ok = Math.hypot(at[0] - r.labelPoint[0], at[1] - r.labelPoint[1]) < magnet;
    const m = misses[pieceId] ?? 0;
    if (ok) {
      sfx("snap");
      const next = new Set([...placed, pieceId]);
      setPlaced(next);
      setSelected(null);
      setHintSlot(null);
      setMsg(`${e.name} sitzt! ${next.size === pieces.length ? "Das Puzzle ist fertig!" : ""}`);
      rec.record({ objectiveId: rt.objectiveId(config.objective, pieceId), mechanic: "puzzle", correct: true, firstTry: m === 0, hintsUsed: m >= 2 ? 1 : 0, at: Date.now() });
      if (next.size === pieces.length) setTimeout(() => props.onFinish(rec.result()), 900);
      return;
    }
    sfx("try");
    setBounce(pieceId);
    setTimeout(() => setBounce(null), 400);
    setMisses({ ...misses, [pieceId]: m + 1 });
    if (m + 1 >= 2) {
      setHintSlot(r.id);
      setTimeout(() => setHintSlot(null), 1800);
      setMsg(`Schau mal, wo es blinkt – dort gehört ${e.name} hin.`);
    } else setMsg(`Hier passt ${e.name} noch nicht. Tipp: ${e.locationHint ?? "Schau auf die Nachbarn."}`);
  };

  const lastDragEnd = useRef(0);
  const onPiecePointerDown = (ev: React.PointerEvent, id: string) => {
    dragStart.current = { id, x: ev.clientX, y: ev.clientY, active: false };
    const move = (e: PointerEvent) => {
      const s = dragStart.current;
      if (!s) return;
      if (!s.active && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8) return;
      s.active = true;
      setGhost({ id: s.id, x: e.clientX, y: e.clientY });
    };
    const up = (e: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      const s = dragStart.current;
      dragStart.current = null;
      setGhost(null);
      if (!s?.active) return;
      lastDragEnd.current = Date.now();
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const slot = target?.closest("[data-slot]")?.getAttribute("data-slot") ?? null;
      const overMap = Boolean(target?.closest(".mapview"));
      if (!overMap) return;
      attempt(s.id, slot, toSvg(e.clientX, e.clientY));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const ghostEntity = ghost ? rt.entities.get(ghost.id) : undefined;
  const ghostRegion = ghostEntity ? regionOf(ghostEntity) : undefined;

  return (
    <div className="stack">
      <div className="card card-tight row">
        <span className="tag tag-leaf">
          {placed.size} von {pieces.length} gelegt
        </span>
        <span className="tag tag-grey">{level === "anfaenger" ? "Mit Umrissen" : level === "fortgeschritten" ? "Nur Gesamtform" : "Profi: ohne Umrisse"}</span>
        <span className="spacer" />
        <SpeakButton text={msg} />
      </div>
      <p aria-live="polite" style={{ margin: 0, fontWeight: 700 }}>
        {msg}
      </p>
      <div className="puzzle-board">
      <div className="puzzle-tray" role="list" aria-label="Puzzleteile">
        {remaining.map((e) => {
          const r = regionOf(e);
          if (!r) return null;
          const [x, y, w, h] = pathBBox(r.d);
          return (
            <button
              key={e.id}
              type="button"
              role="listitem"
              className={`puzzle-piece ${selected === e.id ? "is-selected" : ""} ${bounce === e.id ? "is-bounce" : ""}`}
              aria-pressed={selected === e.id}
              data-piece={e.id}
              onPointerDown={(ev) => onPiecePointerDown(ev, e.id)}
              onClick={() => {
                if (Date.now() - lastDragEnd.current < 250) return;
                sfx("tap");
                setSelected(selected === e.id ? null : e.id);
                setMsg(`${e.name} ausgewählt. Tippe jetzt auf den richtigen Platz.`);
              }}
            >
              <svg viewBox={`${x - 2} ${y - 2} ${w + 4} ${h + 4}`} width="72" height="60" aria-hidden="true">
                <path d={r.d} fill="#f2b134" stroke="#2b3a3a" strokeWidth={Math.max(w, h) / 50} />
              </svg>
              {e.name}
            </button>
          );
        })}
      </div>
      <MapView
        map={map}
        ariaLabel="Puzzlekarte"
        hidden={hidden}
        svgRef={(el) => (svg.current = el)}
        regionClass={(id) => (hidden.has(id) ? undefined : "is-visited")}
        labelFor={(id) => {
          const e = pieces.find((p) => p.map?.regionId === id);
          return e && placed.has(e.id) && settings.showMapLabels ? e.name : undefined;
        }}
        height="var(--puzzle-map-h)"
      >
        {remaining.map((e) => {
          const r = regionOf(e);
          if (!r) return null;
          const fill = level === "experte" ? "rgba(246,237,217,0.35)" : "#efe5cf";
          const stroke = level === "anfaenger" ? "#8a7a5a" : level === "fortgeschritten" ? "#efe5cf" : "transparent";
          const place = () => {
            if (!selected) {
              setMsg("Wähle zuerst ein Puzzleteil aus.");
              return;
            }
            attempt(selected, r.id, null);
          };
          return (
            <g key={`slot-${r.id}`}>
              <path
                d={r.d}
                data-slot={r.id}
                fill={fill}
                stroke={stroke}
                strokeWidth={1}
                strokeDasharray={level === "anfaenger" ? "4 3" : undefined}
                vectorEffect="non-scaling-stroke"
                className={hintSlot === r.id ? "region is-hint" : undefined}
                style={{ cursor: selected ? "pointer" : "default" }}
                onClick={place}
                tabIndex={selected ? 0 : -1}
                role="button"
                aria-label="Freier Platz auf der Karte"
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    place();
                  }
                }}
              />
              {(r.area ?? 9999) < 2000 && r.labelPoint && level === "anfaenger" && (
                <circle cx={r.labelPoint[0]} cy={r.labelPoint[1]} r={9} data-slot={r.id} className="small-hit" onClick={place} />
              )}
            </g>
          );
        })}
      </MapView>
      </div>
      {ghost && ghostRegion && (
        (() => {
          const [x, y, w, h] = pathBBox(ghostRegion.d);
          const s = unitPx();
          const lp = ghostRegion.labelPoint ?? [x + w / 2, y + h / 2];
          return (
            <svg
              className="drag-ghost"
              style={{ left: ghost.x - (lp[0] - x) * s, top: ghost.y - (lp[1] - y) * s, transform: "none", opacity: 0.85 }}
              width={w * s}
              height={h * s}
              viewBox={`${x} ${y} ${w} ${h}`}
              aria-hidden="true"
            >
              <path d={ghostRegion.d} fill="#f2b134" stroke="#2b3a3a" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            </svg>
          );
        })()
      )}
    </div>
  );
}
