/** Einstellungen des Kindes: Vorlesen, Klänge, Musik, Darstellung. Lernzeit und Schwierigkeit stellen Erwachsene ein. */
import { TopBar } from "../../components/TopBar";
import { useActiveProfile, useStore } from "../../platform/store";
import { setMusic, sfx } from "../../services/audio";
import { speak, speechSupported } from "../../services/speech";
import type { Settings } from "../../platform/types";

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <strong>{label}</strong>
        {hint && (
          <>
            <br />
            <span className="small muted">{hint}</span>
          </>
        )}
      </span>
    </label>
  );
}

export function SettingsView() {
  const p = useActiveProfile();
  const update = useStore((s) => s.updateSettings);
  if (!p) return null;
  const s = p.settings;
  const set = (patch: Partial<Settings>) => update(patch);
  return (
    <>
      <TopBar back={{ name: "home" }} title="Einstellungen" />
      <main className="page page-narrow stack">
        <section className="card stack">
          <h2>Hören</h2>
          <Toggle label="Vorlesen-Knöpfe anzeigen" checked={s.speech} onChange={(v) => set({ speech: v })} hint={speechSupported() ? "Texte werden nur vorgelesen, wenn du auf den Lautsprecher tippst." : "Dieser Browser kann leider nicht vorlesen."} />
          {s.speech && speechSupported() && (
            <div className="field">
              <label htmlFor="rate">Vorlese-Tempo</label>
              <div className="row">
                <input id="rate" type="range" min={0.6} max={1.3} step={0.05} value={s.speechRate} onChange={(e) => set({ speechRate: Number(e.target.value) })} style={{ flex: 1, minHeight: 40 }} />
                <button type="button" className="btn btn-ghost btn-small" onClick={() => speak("So schnell lese ich vor.", s.speechRate)}>
                  Probe
                </button>
              </div>
            </div>
          )}
          <Toggle
            label="Klänge"
            checked={s.sfx}
            onChange={(v) => {
              set({ sfx: v });
              if (v) setTimeout(() => sfx("correct"), 50);
            }}
            hint="Leise Töne bei richtigen Antworten und Stempeln."
          />
          <Toggle
            label="Hintergrundmusik"
            checked={s.music}
            onChange={(v) => {
              set({ music: v });
              setMusic(v);
            }}
            hint="Ruhige Melodie. Startet nur, wenn du sie hier einschaltest."
          />
        </section>
        <section className="card stack">
          <h2>Sehen</h2>
          <Toggle label="Große Schrift" checked={s.largeText} onChange={(v) => set({ largeText: v })} />
          <Toggle label="Weniger Bewegung" checked={s.reducedMotion} onChange={(v) => set({ reducedMotion: v })} hint="Keine Animationen, der Zug springt direkt zur Station." />
          <Toggle label="Farben mit Mustern und Namen" checked={s.accessibleColors} onChange={(v) => set({ accessibleColors: v })} hint="Flaggen und Karten zeigen zusätzlich Muster und Farbnamen." />
          <Toggle label="Namen auf der Entdeckerkarte" checked={s.showMapLabels} onChange={(v) => set({ showMapLabels: v })} />
        </section>
      </main>
    </>
  );
}
