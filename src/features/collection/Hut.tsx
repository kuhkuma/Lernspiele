/** Entdeckerhütte: Sammelstücke auf Regalplätze stellen. Keine Zufallsbelohnungen, nichts zu kaufen. */
import { useState } from "react";
import { Illustration } from "../../assets/illustrations/Illustration";
import { Companion } from "../../components/Companion";
import { TopBar } from "../../components/TopBar";
import { availableModules, useActiveProfile, useStore } from "../../platform/store";
import { sfx } from "../../services/audio";

export function Hut() {
  const profile = useActiveProfile();
  const imported = useStore((s) => s.importedModules);
  const place = useStore((s) => s.placeInHut);
  const [selected, setSelected] = useState<string | null>(null);
  if (!profile) return null;
  const modules = availableModules({ importedModules: imported });
  const itemInfo = (key: string) => {
    const [mid, iid] = key.split("/");
    const m = modules.find((x) => x.id === mid);
    return m?.rewards.items.find((i) => i.id === iid);
  };
  const owned = profile.rewards.items.filter((k) => itemInfo(k));
  return (
    <>
      <TopBar back={{ name: "home" }} title="Entdeckerhütte" />
      <main className="page stack">
        <Companion
          text={
            owned.length
              ? selected
                ? `Wohin soll „${itemInfo(selected)?.name}“? Tippe auf einen Regalplatz.`
                : "Das ist deine Hütte! Tippe ein Sammelstück an und dann einen Platz im Regal."
              : "Deine Hütte ist noch leer. Für jedes geschaffte Abenteuer bekommst du ein Sammelstück."
          }
        />
        <div className="hut">
          <div className="shelf" role="group" aria-label="Regal">
            {profile.hut.map((slot, i) => {
              const info = slot ? itemInfo(slot) : undefined;
              return (
                <button
                  key={i}
                  type="button"
                  className={`shelf-slot ${selected ? "is-target" : ""}`}
                  aria-label={info ? `Platz ${i + 1}: ${info.name}${selected ? " – hier abstellen" : " – antippen zum Herausnehmen"}` : `Platz ${i + 1}: leer`}
                  onClick={() => {
                    if (selected) {
                      place(i, selected);
                      setSelected(null);
                      sfx("snap");
                    } else if (slot) {
                      place(i, null);
                      sfx("tap");
                    }
                  }}
                >
                  {info && <Illustration id={info.illustration} size={64} title={info.name} />}
                </button>
              );
            })}
          </div>
        </div>
        <section className="card">
          <h2>Deine Sammlung</h2>
          {owned.length === 0 ? (
            <p className="muted">Noch keine Sammelstücke.</p>
          ) : (
            <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
              {owned.map((k) => {
                const info = itemInfo(k)!;
                const onShelf = profile.hut.includes(k);
                return (
                  <button key={k} type="button" className={`card card-button ${selected === k ? "is-selected" : ""}`} style={{ alignItems: "center", boxShadow: selected === k ? "0 0 0 4px var(--c-mustard)" : undefined }} aria-pressed={selected === k} onClick={() => setSelected(selected === k ? null : k)}>
                    <Illustration id={info.illustration} size={64} />
                    <strong>{info.name}</strong>
                    <span className="small muted center">{info.description}</span>
                    {onShelf && <span className="tag tag-leaf">im Regal</span>}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
