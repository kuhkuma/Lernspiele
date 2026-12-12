/** Freie Erkundung (mit Karte) und Wissenskarten. Keine Bewertung – Kennenlernen. */
import { useMemo, useState } from "react";
import { Illustration } from "../assets/illustrations/Illustration";
import { Flag } from "../components/Flag";
import { MapView } from "../components/MapView";
import { SpeakButton } from "../components/SpeakButton";
import { attrText, type ModuleRuntime } from "../engine/runtime";
import { useStore } from "../platform/store";
import type { Entity } from "../schemas/module";
import type { GameProps } from "./common";

interface FieldSpec {
  field: string;
  label: string;
}

export function objectivesOfEntity(rt: ModuleRuntime, entityId: string): string[] {
  return [...rt.objectives.values()].filter((o) => o.entityId === entityId).map((o) => o.id);
}

export function EntityCard({ entity, fields, accessible, includeOptional = true, compact }: { entity: Entity; fields: FieldSpec[]; accessible: boolean; includeOptional?: boolean; compact?: boolean }) {
  const facts = entity.facts.filter((f) => includeOptional || !f.optional);
  const lines = fields.map((f) => `${f.label}: ${attrText(entity, f.field)}`);
  const speakText = [entity.name, ...lines, ...facts.map((f) => f.text)].join(". ");
  return (
    <article className="card" data-entity-card={entity.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
        {entity.illustration && <Illustration id={entity.illustration} size={compact ? 56 : 76} />}
        <div style={{ flex: 1 }}>
          <h2 style={{ marginBottom: 6 }}>{entity.name}</h2>
          {entity.flag && <Flag flag={entity.flag} width={90} accessible={accessible} label={entity.name} />}
        </div>
        <SpeakButton text={speakText} />
      </div>
      {fields.length > 0 && (
        <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 12px" }}>
          {fields.map((f) => (
            <div key={f.field} style={{ display: "contents" }}>
              <dt className="muted">{f.label}</dt>
              <dd style={{ margin: 0, fontWeight: 800 }}>{attrText(entity, f.field)}</dd>
            </div>
          ))}
        </dl>
      )}
      {entity.locationHint && <p style={{ margin: 0 }}>{entity.locationHint}</p>}
      {facts.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          {facts.map((f, i) => (
            <li key={i}>
              {f.text} {f.optional && <span className="tag tag-sun">Zusatzwissen</span>}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

interface ExploreConfig {
  pool: { kinds: string[]; ids?: string[] };
  mapId?: string;
  fields: FieldSpec[];
  showFlag: boolean;
}

export function ExploreGame(props: GameProps<ExploreConfig>) {
  const { rt, config, settings } = props;
  const markSeen = useStore((s) => s.markSeen);
  const pool = useMemo(() => rt.entitiesOfPool(config.pool), [rt, config.pool]);
  const map = config.mapId ? rt.maps.get(config.mapId) : undefined;
  const [current, setCurrent] = useState<string | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [labels, setLabels] = useState(settings.showMapLabels);
  const [capitals, setCapitals] = useState(true);
  const [physical, setPhysical] = useState(pool.some((e) => e.kind === "fluss" || e.kind === "gebirge"));
  const need = Math.max(1, Math.ceil(pool.length / 2));
  const regionToEntity = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of pool) if (e.map && e.map.mapId === config.mapId) m.set(e.map.regionId, e.id);
    return m;
  }, [pool, config.mapId]);
  const isRegion = (rid: string) => Boolean(map?.regions.some((r) => r.id === rid));

  const open = (entityId: string) => {
    setCurrent(entityId);
    if (!seen.has(entityId)) {
      setSeen(new Set([...seen, entityId]));
      markSeen(rt.module.id, objectivesOfEntity(rt, entityId));
    }
  };
  const currentEntity = current ? rt.entities.get(current) : undefined;
  const selectable = useMemo(() => new Set([...regionToEntity.keys()].filter(isRegion)), [regionToEntity]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="stack">
      <div className="card card-tight row" style={{ gap: 10 }}>
        <span className="tag tag-leaf">
          Entdeckt: {seen.size} von {pool.length}
        </span>
        {map && (
          <>
            <label className="toggle">
              <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> Namen
            </label>
            {pool.some((e) => e.marker) && (
              <label className="toggle">
                <input type="checkbox" checked={capitals} onChange={(e) => setCapitals(e.target.checked)} /> Hauptstädte
              </label>
            )}
            {(map.lines.length > 0 || map.areas.length > 0) && (
              <label className="toggle">
                <input type="checkbox" checked={physical} onChange={(e) => setPhysical(e.target.checked)} /> Flüsse &amp; Gebirge
              </label>
            )}
          </>
        )}
        <span className="spacer" />
        <button type="button" className="btn btn-sun" disabled={seen.size < need} onClick={() => props.onFinish({ total: 0, independent: 0, stars: 3 })}>
          {seen.size < need ? `Noch ${need - seen.size} entdecken` : "Fertig erkundet"}
        </button>
      </div>
      <div className="grid-2" style={{ alignItems: "start" }}>
        {map ? (
          <MapView
            map={map}
            ariaLabel={`Entdeckerkarte ${map.title}`}
            selectable={selectable}
            onSelect={(rid) => {
              const id = regionToEntity.get(rid);
              if (id) open(id);
            }}
            showLines={physical}
            showAreas={physical}
            onSelectFeature={(fid) => {
              const id = regionToEntity.get(fid);
              if (id) open(id);
            }}
            activeFeature={currentEntity?.map?.regionId}
            focus={map.id === "europa" ? ["DE", ...selectable] : undefined}
            regionClass={(rid) => {
              const id = regionToEntity.get(rid);
              if (id && id === current) return "is-active";
              if (id && seen.has(id)) return "is-visited";
              if (!id) return "is-dim";
              return undefined;
            }}
            labelFor={(rid) => {
              const id = regionToEntity.get(rid);
              if (rid === "DE" && !id) return "Deutschland";
              if (!labels || !id) return undefined;
              return rt.entities.get(id)?.name;
            }}
            markers={
              capitals
                ? pool.flatMap((e) => (e.marker && e.kind !== "gebirge" ? [{ id: e.id, lat: e.marker.lat, lon: e.marker.lon, ...(labels ? { label: e.marker.label } : {}), kind: "capital" as const }] : []))
                : []
            }
          />
        ) : null}
        <div className="stack">
          {currentEntity ? (
            <EntityCard entity={currentEntity} fields={config.fields} accessible={settings.accessibleColors} />
          ) : (
            <div className="card">
              <p style={{ margin: 0 }}>{map ? "Tippe auf die Karte oder auf einen Namen, um mehr zu erfahren." : "Tippe auf einen Namen, um mehr zu erfahren."}</p>
            </div>
          )}
          <div className="choice-chips" aria-label="Alle Ziele als Liste">
            {pool.map((e) => (
              <button key={e.id} type="button" className="chip" aria-pressed={current === e.id} onClick={() => open(e.id)}>
                {seen.has(e.id) ? "✓ " : ""}
                {e.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CardsConfig {
  pool: { kinds: string[]; ids?: string[] };
  fields: FieldSpec[];
  includeOptional: boolean;
}

export function KnowledgeCardsGame(props: GameProps<CardsConfig>) {
  const { rt, config, settings } = props;
  const markSeen = useStore((s) => s.markSeen);
  const pool = useMemo(() => rt.entitiesOfPool(config.pool), [rt, config.pool]);
  const [i, setI] = useState(0);
  const e = pool[i];
  const go = (n: number) => {
    const next = Math.max(0, Math.min(pool.length - 1, n));
    setI(next);
    const ent = pool[next];
    if (ent) markSeen(rt.module.id, objectivesOfEntity(rt, ent.id));
  };
  if (!e) return null;
  return (
    <div className="stack" style={{ maxWidth: 680, margin: "0 auto" }}>
      <div className="row row-between">
        <span className="tag">
          Karte {i + 1} von {pool.length}
        </span>
      </div>
      <EntityCard key={e.id} entity={e} fields={config.fields} accessible={settings.accessibleColors} includeOptional={config.includeOptional} />
      <div className="row row-between">
        <button type="button" className="btn btn-ghost" disabled={i === 0} onClick={() => go(i - 1)}>
          ← Zurück
        </button>
        {i + 1 < pool.length ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (i === 0) markSeen(rt.module.id, objectivesOfEntity(rt, e.id));
              go(i + 1);
            }}
          >
            Nächste Karte →
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-sun"
            onClick={() => {
              markSeen(rt.module.id, objectivesOfEntity(rt, e.id));
              props.onFinish({ total: 0, independent: 0, stars: 3 });
            }}
          >
            Alle Karten gelesen ✓
          </button>
        )}
      </div>
    </div>
  );
}
